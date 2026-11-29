from __future__ import annotations
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class PetFoundationTests(unittest.TestCase):
    def test_portrait_boot_scene_and_runtime(self):
        project = (ROOT / "project.godot").read_text(encoding="utf-8")
        self.assertIn('run/main_scene="res://scenes/pet_home.tscn"', project)
        self.assertIn("window/size/viewport_width=720", project)
        self.assertIn("window/size/viewport_height=1280", project)
        self.assertIn("window/handheld/orientation=1", project)
        self.assertIn('PetRuntime="*res://pet/pet_runtime.gd"', project)

    def test_offline_progression_is_bounded(self):
        config = json.loads((ROOT / "data/pet/pet_config.json").read_text(encoding="utf-8"))
        self.assertGreater(config["max_offline_hours"], 0)
        self.assertLessEqual(config["max_offline_hours"], 24)
        self.assertGreaterEqual(config["offline_decay_multiplier"], 0)
        self.assertLessEqual(config["offline_decay_multiplier"], 1)
        self.assertEqual(set(config["decay_per_hour"]), {"hunger", "energy", "hygiene", "fun", "affection"})

    def test_ai_agents_are_separate_from_ui(self):
        coordinator = (ROOT / "pet/pet_agent_coordinator.gd").read_text(encoding="utf-8")
        home = (ROOT / "pet/pet_home.gd").read_text(encoding="utf-8")
        self.assertIn("BEHAVIOR_SCRIPT", coordinator)
        self.assertIn("NEEDS_SCRIPT", coordinator)
        self.assertIn("INTERACTION_SCRIPT", coordinator)
        self.assertIn("PetRuntime.interact(action)", home)
        self.assertNotIn("SaveSystem", coordinator)

    def test_ai_actions_and_interactions_are_explicit(self):
        behavior = (ROOT / "pet/pet_behavior_agent.gd").read_text(encoding="utf-8")
        interaction = (ROOT / "pet/pet_interaction_agent.gd").read_text(encoding="utf-8")
        for action in ("eat", "sleep", "bath", "play", "seek_attention", "idle"):
            self.assertIn(action, behavior)
        for action in ("tap", "pet", "play", "feed", "bath", "sleep"):
            self.assertIn(f'"{action}"', interaction)

    def test_state_uses_bounded_need_scale(self):
        state = (ROOT / "pet/pet_state.gd").read_text(encoding="utf-8")
        self.assertIn("clampf(float(value), 0.0, 100.0)", state)
        self.assertIn('"hunger"', state)
        self.assertIn('"affection"', state)

if __name__ == "__main__":
    unittest.main()
