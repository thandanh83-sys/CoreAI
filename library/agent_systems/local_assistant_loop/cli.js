#!/usr/bin/env node
import { createInterface } from "node:readline/promises";
import { homedir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { UnifiedMemory } from "../../memory_systems/unified_memory/index.js";
import {
  createOpenMindLocalAssistant,
  createUnifiedMemoryAdapter
} from "./index.js";
import { OPENMIND_ASSISTANT_NAME } from "../../foundation_models/identity.js";
import { searchPublicWeb } from "../../knowledge_systems/web_search/index.js";
import { calculateExpression } from "../../capabilities/calculation/index.js";

function requiredId(value, name) {
  if (typeof value !== "string" || !/^[a-z0-9][a-z0-9._:-]{0,127}$/.test(value)) {
    throw new Error(name + " must be a normalized local identifier.");
  }
  return value;
}

export async function runPersonalAssistant({
  input = process.stdin,
  output = process.stdout,
  env = process.env
} = {}) {
  const memoryPath = env.OPENMIND_MEMORY_PATH?.trim() ||
    path.join(homedir(), ".openmind", "memory.json");
  const scopeId = requiredId(env.OPENMIND_MEMORY_SCOPE || "local-user", "OPENMIND_MEMORY_SCOPE");
  const actorId = requiredId(env.OPENMIND_MEMORY_ACTOR || "local-user", "OPENMIND_MEMORY_ACTOR");
  const memory = createUnifiedMemoryAdapter(new UnifiedMemory({ filePath: memoryPath }));
  const { assistant, runtime } = await createOpenMindLocalAssistant({ memory });
  const terminal = createInterface({ input, output });

  try {
    output.write(OPENMIND_ASSISTANT_NAME + " · trợ lý AI cá nhân · chạy local · một bộ não duy nhất\n");
    output.write("Bộ nhớ local: " + memoryPath + "\n");
    output.write("Lệnh: /calc <biểu thức> · /search <từ khóa> · /exit\nDữ liệu bộ nhớ được lưu trên máy này.\n\n");
    while (true) {
      const line = await terminal.question("Bạn: ");
      const message = line.trim();
      if (!message) continue;
      if (["/exit", "/quit", "exit"].includes(message.toLocaleLowerCase())) break;
      try {
        let result;
        if (message.toLocaleLowerCase().startsWith("/calc ")) {
          const expression = message.slice(6).trim();
          const calculation = calculateExpression(expression);
          output.write("Kết quả: " + calculation.value + "\n\n");
        } else if (message.toLocaleLowerCase().startsWith("/search ")) {
          const query = message.slice(8).trim();
          if (!query) {
            output.write("Cú pháp: /search <từ khóa>\n\n");
            continue;
          }
          const search = await searchPublicWeb({query, baseUrl: env.OPENMIND_SEARCH_URL});
          if (!search.results.length) {
            output.write("Không tìm thấy kết quả phù hợp cho: " + query + "\n\n");
            continue;
          }
          output.write("Kết quả tìm kiếm cho: " + query + "\n");
          for (const [index, source] of search.results.entries()) {
            output.write("\n[" + (index + 1) + "] " + (source.title || "Không có tiêu đề") + "\n");
            output.write(source.url + "\n");
            if (source.publishedDate) output.write("Ngày: " + source.publishedDate + "\n");
            if (source.snippet) output.write(source.snippet + "\n");
          }
          output.write("\n");

        } else {
          result = await assistant.processText({text: message, scopeId, actorId});
          output.write(OPENMIND_ASSISTANT_NAME + ": " + result.text + "\n\n");
        }
      } catch (error) {
        output.write(OPENMIND_ASSISTANT_NAME + " error: " + (error?.code || error?.message || "LOCAL_ASSISTANT_FAILED") + "\n\n");
      }
    }
    return { ok: true, memoryPath };
  } finally {
    terminal.close();
    await runtime.close();
  }
}

const directExecution = process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (directExecution) {
  runPersonalAssistant().catch(error => {
    process.stderr.write(OPENMIND_ASSISTANT_NAME + " Personal Assistant failed: " +
      (error?.code || error?.message || String(error)) + "\n");
    process.exitCode = 1;
  });
}
