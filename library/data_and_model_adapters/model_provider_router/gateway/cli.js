import {startOpenMindGatewayFromEnv} from "./server.js";
const {address}=await startOpenMindGatewayFromEnv();
process.stdout.write("OpenMind Gateway listening on "+address.address+":"+address.port+"\\n");
