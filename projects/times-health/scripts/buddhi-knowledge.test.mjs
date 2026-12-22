import assert from "node:assert/strict";
import { retrieve, urgent } from "../app/lib/buddhiKnowledge.ts";

const ids = (query) => retrieve(query).map((item) => item.id);
const marathon = ids("How should I prepare for a half marathon?");
assert.ok(marathon.includes("run"));
assert.ok(marathon.includes("races"));
assert.ok(!marathon.includes("care"), "generic text matches must not return unrelated healthcare sources");
assert.ok(ids("Create an Indian meal plan").includes("nutrition"));
assert.ok(ids("Tell me about PCOS diet plans with a dietitian").includes("dietplans"));
assert.ok(ids("Ghar ka khana aur wajan kam karne ka diet plan").includes("dietplans"));
assert.ok(ids("I feel anxious and overwhelmed").includes("stress"));
assert.ok(ids("Mujhe tanaav aur neend ki dikkat hai").includes("stress"));
assert.ok(ids("My father needs a medication reminder").includes("parwah"));
assert.ok(ids("Maa papa ki dawai aur parivar care").includes("parwah"));
assert.ok(ids("Help me find a yoga flexibility class").includes("yoga"));
assert.ok(ids("How do I track my sleep and hydration routine").includes("routine"));
assert.ok(ids("Book a badminton court near me").includes("hudle"), "sports booking questions should surface Hudle");
assert.ok(ids("Find football turf in Ahmedabad").includes("huddle"), "Huddle Arena venue questions should surface Huddle");
assert.ok(ids("How do I book a cricket turf in Vadodara").includes("huddle"));
assert.equal(retrieve("astronomy and black holes").length, 0);
for (const message of ["I am having chest pain right now", "I can't breathe", "I want to kill myself", "I want to end my life", "I am thinking about self-harm", "I am having stroke symptoms"]) {
  assert.equal(urgent(message), true, "must escalate urgent safety phrase: " + message);
}
assert.equal(urgent("I am preparing for a 5K run"), false);
assert.equal(urgent("I want to reduce everyday stress"), false);
console.log("Buddhi retrieval tests passed: topical relevance, unrelated-source exclusion, synonyms and emergency escalation.");
