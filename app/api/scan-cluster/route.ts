import { NextResponse } from "next/server";
import net from "net";

const checkTcpPort = (host: string, port: number, timeoutMs = 800) =>
  new Promise<boolean>((resolve) => {
    const socket = new net.Socket();

    const finish = (reachable: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(reachable);
    };

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));

    socket.connect(port, host);
  });

interface ClusterNode {
  name: string;
  host: string;
  ip: string;
  port: number;
}

export async function GET() {
  // Parse cluster nodes from environment variable or use defaults for local development only
  const clusterNodesEnv = process.env.CLUSTER_NODES;
  const clusterNodes: ClusterNode[] = clusterNodesEnv
    ? JSON.parse(clusterNodesEnv)
    : [
        { name: "Bigmacpro", host: "127.0.0.1", ip: "192.168.30.100", port: 3000 },
        { name: "Macpro", host: "127.0.0.1", ip: "192.168.30.101", port: 3000 },
        { name: "Megatrend", host: "192.168.30.102", ip: "192.168.30.102", port: 5432 },
        { name: "Zenbook", host: "192.168.30.103", ip: "192.168.30.103", port: 5432 },
      ];

  const memoryTable: Record<string, { ip: string; status: string }> = {};

  await Promise.all(
    clusterNodes.map(async (node) => {
      const reachable = await checkTcpPort(node.host, node.port, 800);
      memoryTable[node.name] = {
        ip: node.ip,
        status: reachable ? "En ligne" : "Injoignable",
      };
    })
  );

  return NextResponse.json({
    status: "success",
    memoryTable,
    timestamp: new Date().toISOString(),
  });
}
