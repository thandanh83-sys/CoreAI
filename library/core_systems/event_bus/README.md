# Event Bus

Adapted from the signal-based GameEvents pattern. It decouples publishers from consumers without requiring Godot Nodes or signals.

Listeners are invoked from a snapshot, so subscribing/unsubscribing during publication does not mutate the current dispatch pass. One listener throwing does not prevent other listeners from receiving the event; errors are returned in the publish report.
