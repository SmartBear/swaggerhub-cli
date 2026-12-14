// Run in a child process by test/support/color.test.js, so that FORCE_COLOR can
// differ from the pinned default of the main test process (chalk fixes its color
// level on first import, hence one child per color setting).
// Renders every scenario once and prints the results as JSON on stdout.
import nock from 'nock'
import { runCommand } from '@oclif/test'
import { renderTable } from '../../src/support/command/print-table.js'
import { stubConfig } from './index.js'

const description = 'a fairly long description for the narrow width case'
const rows = [{ line: 1, severity: 'critical', description }]
const columns = ['line', 'severity', 'description']

// The table reads the terminal width from this variable on every render
const renderAtWidth = width => {
  if (width) process.env.OCLIF_TABLE_COLUMN_OVERRIDE = String(width)
  else delete process.env.OCLIF_TABLE_COLUMN_OVERRIDE
  return renderTable(rows, columns)
}

const result = {
  table: renderAtWidth(),
  narrow: renderAtWidth(40),
  wide: renderAtWidth(200)
}

delete process.env.OCLIF_TABLE_COLUMN_OVERRIDE
stubConfig()
nock('https://api.swaggerhub.com/standardization')
  .post('/example-org/scan')
  .reply(200, { validation: rows })
// runCommand strips ANSI by default; keep it so the colors are observable
const { stdout } = await runCommand([
  'api:validate:local', '-o', 'example-org', '-f', './test/resources/valid_api.yaml'
], undefined, { stripAnsi: false })
result.command = stdout

console.log(JSON.stringify(result))
