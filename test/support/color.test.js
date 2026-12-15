import { expect } from 'chai'
import { execFile } from 'node:child_process'
import { promisify, stripVTControlCharacters } from 'node:util'
import { fileURLToPath } from 'node:url'

const fixture = fileURLToPath(new URL('../helpers/color-fixture.js', import.meta.url))
const execFileAsync = promisify(execFile)

// The main test process is pinned to plain output (see test/helpers/root-hooks.js),
// so colors have to be enabled out of process. All scenarios are rendered by one
// child per color setting, and the two children run in parallel.
const render = async color => {
  const env = { ...process.env, FORCE_COLOR: color }
  delete env.NO_COLOR
  delete env.OCLIF_TABLE_COLUMN_OVERRIDE
  const { stdout } = await execFileAsync(process.execPath, [fixture], { env })
  return JSON.parse(stdout)
}

const hasAnsi = out => out !== stripVTControlCharacters(out)

// Colored tables pad the last column; that trailing whitespace is not content.
const text = out => stripVTControlCharacters(out).split('\n').map(l => l.trimEnd()).join('\n')

describe('colored output', function () {
  this.timeout(20000)

  let colored
  let plain

  before(async () => {
    [colored, plain] = await Promise.all([render('1'), render('0')])
  })

  describe('renderTable', () => {
    it('emits ANSI codes when colors are forced on', () => {
      expect(hasAnsi(colored.table)).to.equal(true)
    })

    it('has no ANSI codes when colors are off', () => {
      expect(hasAnsi(plain.table)).to.equal(false)
    })

    it('has the same text with and without colors', () => {
      expect(text(colored.table)).to.equal(plain.table)
    })

    it('has the same text with and without colors on a narrow terminal', () => {
      expect(text(colored.narrow)).to.equal(plain.narrow)
    })

    it('truncates rows to a narrow terminal and keeps the full table on a wide one', () => {
      const full = 'a fairly long description for the narrow width case'
      expect(plain.wide).to.contain(full)
      expect(plain.narrow).to.not.contain(full)
      plain.narrow.split('\n').forEach(l => expect(l.length).to.be.at.most(40))
    })
  })

  describe('api:validate:local', () => {
    it('prints colored output whose text matches the plain output', () => {
      expect(hasAnsi(colored.command)).to.equal(true)
      expect(text(colored.command)).to.equal(plain.command)
    })
  })
})
