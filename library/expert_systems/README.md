# Expert systems

An expert is a domain-scoped executable handler with a stable identity, domain and explicit keywords. Register only handlers that actually exist. ExpertRegistry does not manufacture expertise from a label or model name.

`vietnamese_literature.js` adapts the existing Vietnamese literature specialist network into this contract. It registers only specialists whose dependencies are reported ready; translation remains unregistered unless a conversation/provider adapter is supplied. Other subject domains remain unregistered until an executable specialist handler and its tests exist.

Example:

```js
import { ExpertRegistry } from "./index.js";
import { registerVietnameseLiteratureExperts } from "./vietnamese_literature.js";

const experts = new ExpertRegistry();
registerVietnameseLiteratureExperts({ registry:experts, knowledge });
```
