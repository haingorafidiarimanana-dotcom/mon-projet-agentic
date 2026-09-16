import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export async function GET() {
  const clusterNodes = [
    { name: "Bigmacpro", ip: "192.168.30.100" },
    { name: "Macpro", ip: "192.168.30.101" },
    { name: "Megatrend", ip: "192.168.30.102" },
    { name: "Zenbook", ip: "192.168.30.103" },
  ];

  const memoryTable: Record<string, { ip: string; status: string }> = {};

  await Promise.all(
    clusterNodes.map(async (node) => {
      try {
        // timeout court pour éviter blocage long
        await execAsync(`ping -c 1 -W 500 ${node.ip}`);
        memoryTable[node.name] = { ip: node.ip, status: "En ligne" };
      } catch {
        memoryTable[node.name] = { ip: node.ip, status: "Injoignable" };
      }
    })
  );

  return NextResponse.json({
    status: "success",
    memoryTable,
    timestamp: new Date().toISOString(),
  });
}
