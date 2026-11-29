# Event Bus

A small provider-independent publish/subscribe hub adapted from the signal-based GameEvents pattern.

Listeners are invoked from a snapshot, so subscriptions changed during publication affect later dispatches rather than mutating the current pass. A listener failure does not prevent other listeners from receiving the event; failures are returned in the publish report.

The bus decouples publishers from consumers without requiring Godot Nodes, scene ownership or engine signals.
