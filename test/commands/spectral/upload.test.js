import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import sinon from 'sinon'
import { stubConfig } from '../../helpers/index.js'
import config from '../../../src/config/index.js'
import fs from 'fs'

const org = 'org1'
const rulesetName = 'rulesetA'
const rulesetPath = `${org}/${rulesetName}`
const inputDir = 'rules'

describe('invalid spectral:upload', () => {
  it('runs spectral:upload with no ruleset path or directory provided', async () => {
    const { error } = await runCommand(['spectral:upload'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('Access Denied returned when trying to upload ruleset to not existing or not available organization', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/standardization')
      .put(`/spectral-rulesets/${rulesetPath}/zip`)
      .reply(404, 'Access Denied')

    const { error } = await runCommand(['spectral:upload', rulesetPath, inputDir])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('invalid Swagger URL provided in the config', async () => {
    sinon.stub(config, 'isURLValid').returns(false)

    const { error } = await runCommand(['spectral:upload', rulesetPath, inputDir])
    expect(error).to.exist
    expect(error.message).to.equal('Please verify that the configured Swagger URL is correct.')
  })
})

describe('valid spectral:upload', () => {
  const zipBuffer = Buffer.from('PK\x03\x04', 'binary')

  it('runs spectral:upload and uploads zipped ruleset directory', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/standardization')
      .put(`/spectral-rulesets/${rulesetPath}/zip`)
      .reply(200, '{"success":true}', { 'Content-Type': 'application/json' })
    sinon.stub(fs, 'createReadStream').returns(zipBuffer)

    const { stdout, error } = await runCommand(['spectral:upload', rulesetPath, inputDir])
    expect(error).to.be.undefined
    expect(stdout).to.equal('')
  })

  it('throws error if server returns error', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/standardization')
      .put(`/spectral-rulesets/${rulesetPath}/zip`)
      .reply(500, '{"error":"Internal Server Error"}', { 'Content-Type': 'application/json' })
    sinon.stub(fs, 'createReadStream').returns(zipBuffer)

    const { error } = await runCommand(['spectral:upload', rulesetPath, inputDir])
    expect(error).to.exist
    expect(error.message).to.include('Internal Server Error')
  })

  it('throws error if bad request', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/standardization')
      .put(`/spectral-rulesets/${rulesetPath}/zip`)
      .reply(400, '{"error":"Bad Request"}', { 'Content-Type': 'application/json' })
    sinon.stub(fs, 'createReadStream').returns(zipBuffer)

    const { error } = await runCommand(['spectral:upload', rulesetPath, inputDir])
    expect(error).to.exist
    expect(error.message).to.include('Bad Request')
  })
})