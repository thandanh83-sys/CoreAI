/**
 * Unified identity, permission and task runtime.
 *
 * File identity is descriptive, never an execution grant. Permission decisions
 * remain host-owned. Cross-participant messages and tasks pass explicit policy
 * checks before they reach the typed message bus.
 */
export class OpenMindIdentityRuntime {
  constructor({
    identityRegistry,
    messageBus,
    masterCouncil = null,
    authorize = async () => false,
    resolvePermissions = null
  } = {}) {
    if (!identityRegistry || typeof identityRegistry.get !== "function" ||
        typeof identityRegistry.getMetadata !== "function" ||
        typeof identityRegistry.getRelationships !== "function") {
      throw new TypeError("identityRegistry must provide identity and relationship lookup");
    }
    if (!messageBus || typeof messageBus.request !== "function" ||
        typeof messageBus.listParticipants !== "function" ||
        typeof messageBus.register !== "function") {
      throw new TypeError("messageBus must provide request(), register() and listParticipants()");
    }
    if (masterCouncil !== null &&
        (typeof masterCouncil.listMasters !== "function" ||
         typeof masterCouncil.planTogether !== "function" ||
         typeof masterCouncil.runIndependent !== "function")) {
      throw new TypeError("masterCouncil must provide master coordination methods");
    }
    if (typeof authorize !== "function") throw new TypeError("authorize must be a function");
    if (resolvePermissions !== null && typeof resolvePermissions !== "function") {
      throw new TypeError("resolvePermissions must be a host-supplied function or null");
    }
    this.identityRegistry = identityRegistry;
    this.messageBus = messageBus;
    this.masterCouncil = masterCouncil;
    this.authorize = authorize;
    this.resolvePermissions = resolvePermissions;
  }

  /**
   * Resolve a file, submodule or active runtime participant by its canonical ID.
   * A runtime participant is only discoverable while registered on the bus.
   */
  resolveIdentity(reference) {
    if (typeof reference !== "string" || !reference.trim()) {
      return { ok: false, status: "rejected", code: "IDENTITY_REFERENCE_REQUIRED" };
    }
    const value = reference.trim();
    const file = this.identityRegistry.get(value);
    if (file) {
      return {
        ok: true,
        kind: "file",
        id: file.stable_id || file.file_id,
        identity: this.identityRegistry.getMetadata(value),
        relationships: this.identityRegistry.getRelationships(value)
      };
    }

    const submodule = this.identityRegistry.getSubmodule?.(value);
    if (submodule) {
      return {
        ok: true,
        kind: "submodule",
        id: submodule.id,
        identity: { ...submodule },
        relationships: {
          parentRepository: "OpenMind",
          pinnedCommit: submodule.pinned_commit || null,
          dependencies: submodule.dependencies || []
        }
      };
    }

    const participant = this.messageBus.listParticipants().find(item => item.id === value);
    if (participant) {
      const fileIdentity = participant.fileId
        ? this.identityRegistry.getMetadata(participant.fileId)
        : null;
      const master = value.startsWith("om-master:")
        ? this.masterCouncil?.listMasters().find(item => "om-master:" + item.id === value) || null
        : null;
      const domainMaster = !master && participant.domain
        ? this.masterCouncil?.listMasters().find(item => item.tier === "secondary" && item.domain === participant.domain) || null
        : null;
      return {
        ok: true,
        kind: "runtime_participant",
        id: participant.id,
        identity: {
          participantId: participant.id,
          fileId: participant.fileId,
          stableFileId: participant.stableFileId || fileIdentity?.stableId || null,
          role: participant.role,
          domain: participant.domain || null,
          master: master ? {
            id: master.id,
            tier: master.tier,
            parentId: master.parentId,
            coreId: master.coreId
          } : null,
          file: fileIdentity
        },
        relationships: {
          implementationFileId: participant.fileId,
          parentMasterId: master?.parentId || null,
          domainMasterId: domainMaster ? "om-master:" + domainMaster.id : null,
          domain: participant.domain || master?.domain || null,
          messageTypes: {
            receives: [...(participant.allowedTypes || [])],
            publishes: [...(participant.eventTypes || [])]
          }
        }
      };
    }

    return { ok: false, status: "not_found", code: "IDENTITY_NOT_FOUND", reference: value };
  }

  identify(reference) {
    return this.resolveIdentity(reference);
  }

  describeNetwork() {
    return {
      ok: true,
      files: this.identityRegistry.getSummary(),
      participants: this.messageBus.listParticipants(),
      masters: this.masterCouncil?.listMasters() || [],
      messaging: this.messageBus.getStatus?.() || { status: "unknown" },
      permissionResolverConfigured: typeof this.resolvePermissions === "function"
    };
  }

  async _authorize({ principal, action, resource, context = {} }) {
    if (!principal || typeof principal !== "object" ||
        typeof action !== "string" || !action.trim()) return false;
    try {
      return await this.authorize({ principal, action, resource, context }) === true;
    } catch {
      return false;
    }
  }

  /**
   * Return the host's effective permission view. No local role or file metadata
   * is ever promoted into an allow decision.
   */
  async getPermissions({ principal, reference, context = {} } = {}) {
    if (!principal || typeof principal !== "object") {
      return { ok: false, status: "rejected", code: "TRUSTED_PRINCIPAL_REQUIRED" };
    }
    if (typeof this.resolvePermissions !== "function") {
      return { ok: false, status: "unavailable", code: "IDENTITY_PERMISSION_LOOKUP_UNAVAILABLE" };
    }
    const resolved = this.resolveIdentity(reference);
    if (!resolved.ok) return resolved;
    try {
      const permissions = await this.resolvePermissions({
        principal,
        resource: resolved,
        context
      });
      if (permissions === null || permissions === undefined) {
        return { ok: false, status: "unavailable", code: "IDENTITY_PERMISSION_DATA_UNAVAILABLE", resource: resolved };
      }
      if (permissions && typeof permissions === "object" && permissions.ok === false) {
        return { ...permissions, resource: resolved };
      }
      return {
        ok: true,
        status: "resolved",
        principal: { type: principal.type || null, id: principal.id || null, tenantId: principal.tenantId || null },
        resource: resolved,
        permissions
      };
    } catch {
      return { ok: false, status: "unavailable", code: "IDENTITY_PERMISSION_LOOKUP_FAILED", resource: resolved };
    }
  }

  async checkPermission({ principal, action, reference, context = {} } = {}) {
    const resolved = this.resolveIdentity(reference);
    if (!resolved.ok) return resolved;
    if (typeof action !== "string" || !action.trim()) {
      return { ok: false, status: "rejected", code: "PERMISSION_ACTION_REQUIRED" };
    }
    const allowed = await this._authorize({ principal, action, resource: resolved, context });
    return {
      ok: true,
      status: allowed ? "allowed" : "denied",
      allowed,
      action,
      resourceId: resolved.id || reference,
      code: allowed ? null : "IDENTITY_PERMISSION_DENIED"
    };
  }

  async sendMessage({ principal, from, to, type, payload = {}, timeoutMs, context = {} } = {}) {
    const participants = new Map(this.messageBus.listParticipants().map(item => [item.id, item]));
    const sender = participants.get(from);
    const recipient = participants.get(to);
    if (!sender) return { ok: false, status: "rejected", code: "UNKNOWN_MESSAGE_SENDER" };
    if (!recipient) return { ok: false, status: "rejected", code: "UNKNOWN_MESSAGE_RECIPIENT" };
    const allowed = await this._authorize({
      principal, action: "identity.message.send",
      resource: { from: sender, to: recipient, type },
      context
    });
    if (!allowed) return { ok: false, status: "denied", code: "IDENTITY_MESSAGE_PERMISSION_DENIED" };
    return this.messageBus.request({ from, to, type, payload, ...(timeoutMs ? { timeoutMs } : {}) });
  }

  /**
   * Send a task envelope to an already registered participant. The receiver
   * must allow the message type and must authorize the sender independently
   * through registerTaskHandler().
   */
  async sendTask({
    principal, from, to, taskId, type = "identity.task",
    task, options = {}, timeoutMs, context = {}
  } = {}) {
    if (typeof taskId !== "string" || !taskId.trim()) {
      return { ok: false, status: "rejected", code: "TASK_ID_REQUIRED" };
    }
    if (task === undefined || task === null) {
      return { ok: false, status: "rejected", code: "TASK_PAYLOAD_REQUIRED" };
    }
    const participants = new Map(this.messageBus.listParticipants().map(item => [item.id, item]));
    const sender = participants.get(from);
    const recipient = participants.get(to);
    if (!sender) return { ok: false, status: "rejected", code: "UNKNOWN_MESSAGE_SENDER" };
    if (!recipient) return { ok: false, status: "rejected", code: "UNKNOWN_MESSAGE_RECIPIENT" };
    const allowed = await this._authorize({
      principal,
      action: "identity.task.send",
      resource: { taskId, from: sender, to: recipient, type },
      context
    });
    if (!allowed) return { ok: false, status: "denied", code: "IDENTITY_TASK_PERMISSION_DENIED" };
    return this.messageBus.request({
      from, to, type,
      payload: { taskId, task, options },
      ...(timeoutMs ? { timeoutMs } : {})
    });
  }

  /**
   * Register a typed task receiver. Registration itself is a trusted-code
   * operation; each incoming task is still checked against host policy.
   */
  registerTaskHandler({
    id, fileId, role = "runtime-module", domain = null,
    allowedTypes = ["identity.task"], eventTypes = [], handler
  } = {}) {
    if (typeof handler !== "function") throw new TypeError("task handler is required");
    if (!Array.isArray(allowedTypes) || !allowedTypes.length) {
      throw new TypeError("allowedTypes must be a non-empty array");
    }
    return this.messageBus.register({
      id, fileId, role, domain, allowedTypes, eventTypes,
      handler: async envelope => {
        const payload = envelope?.payload;
        if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
            typeof payload.taskId !== "string" || !payload.taskId.trim() ||
            payload.task === undefined) {
          return { ok: false, status: "rejected", code: "INVALID_TASK_ENVELOPE" };
        }
        const senderPrincipal = {
          type: "runtime_participant",
          id: envelope.from,
          role: envelope.fromRole,
          fileId: envelope.fromFileId || null
        };
        const allowed = await this._authorize({
          principal: senderPrincipal,
          action: "identity.task.receive",
          resource: {
            taskId: payload.taskId,
            sender: { id: envelope.from, role: envelope.fromRole, fileId: envelope.fromFileId || null },
            receiver: { id, role, fileId },
            type: envelope.type
          },
          context: { traceId: envelope.traceId }
        });
        if (!allowed) return { ok: false, status: "denied", code: "IDENTITY_TASK_RECEIVE_DENIED" };
        return handler({
          ...envelope,
          taskId: payload.taskId,
          task: payload.task,
          taskOptions: payload.options || {}
        });
      }
    });
  }

  async planAcrossDomains({ principal, goal, maxMasters, context = {} } = {}) {
    if (!this.masterCouncil) return { ok: false, status: "unavailable", code: "MASTER_COUNCIL_UNAVAILABLE" };
    const routes = this.masterCouncil.resolveAll(goal, { maxMasters });
    const allowed = await this._authorize({
      principal, action: "master.plan.parallel",
      resource: { masterIds: routes.map(item => item.id), domains: routes.map(item => item.domain) },
      context
    });
    if (!allowed) return { ok: false, status: "denied", code: "PARALLEL_MASTER_PERMISSION_DENIED", routes };
    return this.masterCouncil.planTogether(goal, { maxMasters });
  }

  async runIndependentTasks({ principal, tasks, maxConcurrency, context = {} } = {}) {
    if (!this.masterCouncil) return { ok: false, status: "unavailable", code: "MASTER_COUNCIL_UNAVAILABLE" };
    if (!Array.isArray(tasks) || tasks.length === 0) {
      return { ok: false, status: "rejected", code: "TASKS_REQUIRED" };
    }
    const routes = tasks.map(task => {
      const master = task?.masterId
        ? this.masterCouncil.listMasters().find(item => item.id === task.masterId)
        : this.masterCouncil.resolve(task?.goal);
      return { taskId: task?.id ?? null, masterId: master?.id || null, domain: master?.domain || null };
    });
    if (routes.some(item => !item.masterId)) {
      return { ok: false, status: "rejected", code: "UNKNOWN_TASK_MASTER", routes };
    }
    const allowed = await this._authorize({
      principal, action: "master.task.delegate",
      resource: { tasks: routes },
      context
    });
    if (!allowed) return { ok: false, status: "denied", code: "MASTER_TASK_PERMISSION_DENIED", routes };
    return this.masterCouncil.runIndependent(
      tasks.map(task => ({ ...task, options: { ...(task.options || {}), principal } })),
      { ...(maxConcurrency ? { maxConcurrency } : {}) }
    );
  }
}

export default OpenMindIdentityRuntime;
