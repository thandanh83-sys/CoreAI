# Vietnam Protection Suite — Review Notes

## Placement

This profile is stored under `configs/proxy/` as a network configuration asset. It is deliberately separate from `library/`: DNS, proxy routing and domain block rules are not AI components.

## Included

- User-provided DNS resolver and fallback preferences.
- User-provided ad, analytics, telemetry and tracker domain rules.
- DIRECT routing exceptions for selected Vietnam-related domains.
- The user's `FINAL,DIRECT` behavior, explicitly documented.

## Excluded or changed

1. **RevenueCat receipt/header scripts removed.** The submitted response and request scripts target subscription receipt/subscriber endpoints and manipulate purchase-related request/response behavior. They are not part of a general privacy profile.
2. **Unresolved YouTube script URLs removed.** The supplied `YOUR_USERNAME/YOUR_REPO` locations are placeholders, not usable script sources. No replacement script was invented.
3. **HTTPS MITM section removed.** The supplied `skip-server-cert-verify = true` disables certificate verification for intercepted traffic. Broad HTTPS interception and bypassed certificate checks weaken TLS identity protection and can expose inspected traffic or break certificate-pinned apps. This profile therefore does not configure MITM.
4. **URL Rewrite entries omitted.** They duplicate domain blocking already represented in `[Rule]`; domain rules are the selected mechanism in this profile.

## Operational caveats

- This is a domain/routing ruleset, not a speed optimizer. DIRECT does not intrinsically make a connection faster.
- `FINAL,DIRECT` sends all unmatched traffic directly, bypassing a proxy policy. This is intentional because it was present in the submitted profile; users expecting all unmatched traffic to use a proxy must review that policy in their own client.
- Blocking broad SDK, analytics and diagnostic domains can affect login, deep links, crash reporting, app telemetry or other application behavior.
- The domain-level YouTube rules do not guarantee removal of in-stream ads.
- DNS providers receive DNS queries sent to them; public DNS is not equivalent to encrypted DNS or an end-to-end privacy guarantee.
- `ipv6 = true` is retained from the supplied file. Test IPv6 routing on the target client and network.

## Validation status

- Static review: performed on the submitted text.
- Parser validation: not performed; target proxy client/version was not specified.
- Runtime/network test: not performed.
- No claim is made that the profile is universally compatible or guarantees ad removal.
