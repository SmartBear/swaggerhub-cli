import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import sinon from 'sinon'
import { stubConfig } from '../../helpers/index.js'
import config from '../../../src/config/index.js'
import fs from 'fs'
import unzipper from 'unzipper'

const org = 'org1'
const rulesetName = 'rulesetA'
const rulesetPath = `${org}/${rulesetName}`
const outputDir = 'rules'

describe('invalid spectral:download', () => {
  it('runs spectral:download with no ruleset path or directory provided', async () => {
    const { error } = await runCommand(['spectral:download'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('Access Denied returned when trying to fetch ruleset of not existing or not available organization', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/standardization')
      .get(`/spectral-rulesets/${rulesetPath}/zip`)
      .reply(404, 'Access Denied')

    const { error } = await runCommand(['spectral:download', rulesetPath, outputDir])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('invalid Swagger URL provided in the config', async () => {
    sinon.stub(config, 'isURLValid').returns(false)

    const { error } = await runCommand(['spectral:download', rulesetPath, outputDir])
    expect(error).to.exist
    expect(error.message).to.equal('Please verify that the configured Swagger URL is correct.')
  })
})

describe('valid spectral:download', () => {
  const zipBuffer = Buffer.from('PK\x03\x04', 'binary')

  it('runs spectral:download and extracts ruleset zip to directory', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/standardization')
      .get(`/spectral-rulesets/${rulesetPath}/zip`)
      .reply(200, zipBuffer, { 'Content-Type': 'application/zip' })
    sinon.stub(fs.promises, 'mkdir').resolves()
    sinon.stub(unzipper.Open, 'buffer').resolves({ extract: ({ path }) => Promise.resolve() })

    const { stdout, error } = await runCommand(['spectral:download', rulesetPath, outputDir])
    expect(error).to.be.undefined
    expect(stdout).to.equal('')
  })


  it('throws error if output directory already exists', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/standardization')
      .get(`/spectral-rulesets/${rulesetPath}/zip`)
      .reply(200, zipBuffer, { 'Content-Type': 'application/zip' })
    sinon.stub(fs.promises, 'mkdir').rejects({ code: 'EEXIST' })

    const { error } = await runCommand(['spectral:download', rulesetPath, outputDir])
    expect(error).to.exist
    expect(error.message).to.include(`Directory already exists: \'${outputDir}\'`)
  })

  it('throws unexpected error', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/standardization')
      .get(`/spectral-rulesets/${rulesetPath}/zip`)
      .reply(200, zipBuffer, { 'Content-Type': 'application/zip' })
    sinon.stub(fs.promises, 'mkdir').rejects({ code: 'UNEXPECTED_ERROR', message: 'Custom error' })

    const { error } = await runCommand(['spectral:download', rulesetPath, outputDir])
    expect(error).to.exist
    expect(error.message).to.include('Custom error')
  })

  it('throws unknown error when the unexpected error has no message', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/standardization')
      .get(`/spectral-rulesets/${rulesetPath}/zip`)
      .reply(200, zipBuffer, { 'Content-Type': 'application/zip' })
    sinon.stub(fs.promises, 'mkdir').rejects({ code: 'UNEXPECTED_ERROR' })

    const { error } = await runCommand(['spectral:download', rulesetPath, outputDir])
    expect(error).to.exist
    expect(error.message).to.include('Unknown error')
  })
})
