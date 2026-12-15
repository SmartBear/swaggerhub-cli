import path from 'path'
import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import { Config } from '@oclif/core'
import sinon from 'sinon'
import prompts from '../../src/support/inquirer/prompts.js'
import config from '../../src/config/index.js'

describe('configure command', () => {
  let promptStub
  let writeStub

  beforeEach(() => {
    promptStub = sinon.stub(prompts, 'ask')
    // Never touch the real config file in the user's config dir.
    sinon.stub(config.fileIO, 'readJSON').returns({ SWAGGERHUB_URL: 'https://api.swaggerhub.com' })
    writeStub = sinon.stub(config.fileIO, 'writeJSON')
  })

  describe('successful configuration', () => {
    it('runs sets up config and logs the location of the file', async () => {
      const answers = { SWAGGERHUB_URL: 'https://example.com/v1', SWAGGERHUB_API_KEY: 'abc-123' }
      promptStub.resolves(answers)

      const { stdout, error } = await runCommand(['configure'])
      expect(error).to.be.undefined
      expect(writeStub.calledOnce).to.be.true
      expect(writeStub.firstCall.args[1]).to.deep.equal(answers)

      const { configDir } = await Config.load(import.meta.url)
      const configFilePath = [...configDir.split(path.sep), 'config.json'].join(path.sep)
      expect(stdout).to.contain(`Saved config to ${configFilePath}`)
    })
  })

  describe('failed configuration', () => {
    it('fails to setup the config and throws an error message', async () => {
      promptStub.rejects()

      const { error } = await runCommand(['configure'])
      expect(error).to.exist
      expect(error.message).to.contain('Failed to write config to')
      expect(writeStub.called).to.be.false
    })
  })
})
