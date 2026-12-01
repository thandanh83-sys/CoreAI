/**
 * Unified identity and task runtime.
 *
 * File identity is descriptive, never an execution grant. Every cross-participant
 * message and delegated task must pass a host-supplied authorization callback.
 */
export class OpenMindIdentityRuntime {
  constructor({ identityRegistry, messageBus, masterCouncil = null, authorize = async () => false } = {}) {
    if (!identityRegistry || typeof identityRegistry.get !== "function" ||
        typeof identityRegistry.getMetadata !== "function" ||
        typeof identityRegistry.getRelationships !== "function") {
      throw new TypeError("identityRegistry must provide identity and relationship lookup");
    }
    if (!messageBus || typeof messageBus.request !== "function" ||
        typeof messageBus.listParticipants !== "function") {
      throw new TypeError("messageBus must provide request() and listParticipants()");
    }
    if (masterCouncil !== null &&
        (typeof masterCouncil.listMasters !== "function" ||
         typeof masterCouncil.planTogether !== "function" ||
         typeof masterCouncil.runIndependent !== "function")) {
      throw new TypeError("masterCouncil must provide master coordination methods");
    }
    if (typeof authorize !== "function") throw new TypeError("authorize must be a function");
    this.identityRegistry = identityRegistry;
    this.messageBus = messageBus;
    this.masterCouncil = masterCouncil;
    this.authorize = authorize;
  }

  identify(reference) {
    const record = this.identityRegistry.get(reference);
    if (!record) return { ok: false, status: "not_found", code: "IDENTITY_NOT_FOUND", reference };
    return {
      ok: true,
      identity: this.identityRegistry.getMetadata(reference),
      relationships: this.identityRegistry.getRelationships(reference)
    };
  }

  resolve(reference) {
    const file = this.identify(reference);
    if (file.ok) return { kind: "file", ...file };
    const participant = this.messageBus.listParticipants().find(item => item.id === reference);
    if (participant) return { ok: true, kind: "participant", participant };
    const master = this.masterCouncil?.listMasters().find(item => item.id === reference);
    if (master) return { ok: true, kind: "master", master };
    return { ok: false, status: "not_found", code: "IDENTITY_NOT_FOUND", reference };
  }

  async checkPermission({ principal, action, resource, context = {} } = {}) {
    const allowed = await this._authorize({ principal, action, resource, context });
    return { ok: true, allowed, effect: allowed ? "allow" : "deny", action };
  }

  async registerParticipant({ principal, participant, context = {} } = {}) {
    if (!participant || typeof participant !== "object") {
      return { ok: false, status: "rejected", code: "PARTICIPANT_REQUIRED" };
    }
    const identity = this.identityRegistry.get(participant.fileId);
    if (!identity) return { ok: false, status: "rejected", code: "PARTICIPANT_FILE_IDENTITY_NOT_FOUND" };
    const allowed = await this._authorize({
      principal, action: "identity.participant.register",
      resource: { id: participant.id, fileId: participant.fileId, role: participant.role },
      context
    });
    if (!allowed) return { ok: false, status: "denied", code: "PARTICIPANT_REGISTRATION_DENIED" };
    try {
      const registered = this.messageBus.register(participant);
      return { ok: true, status: "registered", participant: registered };
    } catch (error) {
      return { ok: false, status: "rejected", code: "PARTICIPANT_REGISTRATION_FAILED",
        error: error instanceof Error ? error.message : String(error) };
    }
  }

  describeNetwork() {
    return {
      ok: true,
      files: this.identityRegistry.getSummary(),
      participants: this.messageBus.listParticipants(),
      masters: this.masterCouncil?.listMasters() || [],
      messaging: this.messageBus.getStatus?.() || { status: "unknown" }
    };
  }

  async _authorize({ principal, action, resource, context = {} }) {
    if (!principal || typeof principal !== "object") return false;
    try {
      return await this.authorize({ principal, action, resource, context }) === true;
    } catch {
      return false;
    }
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
