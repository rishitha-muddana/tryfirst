// Gives any AI model that supports tools (MCP) the ability to try a plan before it answers.
// README.md shows how to connect it.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { FORMAT, parse, report, tryIt } from '../src/world.ts'

const server = new McpServer({ name: 'tryfirst', version: '1.0.0' })
server.registerTool('try_first', {
  title: 'Try a plan before trusting it',
  description: `Use this before answering any question about whether something will fit, or will be done in time. It builds a small pretend version, tries the plan in it, checks every rule, and says how sure to be. Don't answer such questions from memory or by adding things up.\n\n${FORMAT}`,
  inputSchema: { world: z.record(z.string(), z.unknown()).describe('The question as one JSON object, in one of the two shapes described.') },
}, ({ world }) => {
  try { return { content: [{ type: 'text', text: report(tryIt(parse(world))) }] } }
  catch (e) { return { isError: true, content: [{ type: 'text', text: (e as Error).message }] } }
})
await server.connect(new StdioServerTransport())
