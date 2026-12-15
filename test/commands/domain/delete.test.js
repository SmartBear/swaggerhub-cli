import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import sinon from 'sinon'
import prompts from '../../../src/support/inquirer/prompts.js'
import { stubConfig } from '../../helpers/index.js'
const domainId = 'org/domain'
const versionId = 'org/domain/1.0.0'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('valid domain:delete', () => {
  it('runs domain:delete on domain version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .delete('/org/domain/1.0.0')
      .query({ force: 'true' })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:delete', versionId])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Deleted version 1.0.0 of domain '${domainId}'`)
  })

  it('runs domain:delete on domain defintion with -f flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .delete('/org/domain')
      .query({ force: 'true' })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:delete', domainId, '-f'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Deleted domain '${domainId}'`)
  })

  it('runs domain:delete on domain defintion with --force flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .delete('/org/domain')
      .query({ force: 'true' })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:delete', domainId, '--force'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Deleted domain '${domainId}'`)
  })
})

describe('invalid domain:delete command issues', () => {
  it('runs domain:delete with no identifier provided', async () => {
    const { error } = await runCommand(['domain:delete'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:delete with only org identifier provided', async () => {
    const { error } = await runCommand(['domain:delete', 'owner'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})


describe('domain:delete error responses', () => {
  it('runs domain:delete with domain that does not exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .delete('/org/domain')
      .query({ force: 'true' })
      .reply(404, `{ "code": 404, "message": "Unknown domain ${domainId}"}`)

    const { error } = await runCommand(['domain:delete', domainId, '-f'])
    expect(error).to.exist
    expect(error?.message).to.contain(`Unknown domain ${domainId}`)
  })
})


describe('inquirer prompts', () => {
  let promptStub

  beforeEach(() => {
    promptStub = sinon.stub(prompts, 'confirm')
  })

  it('runs domain:delete on domain defintion', async () => {
    promptStub.returns(Promise.resolve(true))
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .delete('/org/domain')
      .query({ force: 'true' })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:delete', domainId])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Deleted domain '${domainId}'`)
  })

  it('runs domain:delete on domain, enter \'No\' on confirmation', async () => {
    promptStub.returns(Promise.resolve(false))
    stubConfig(shubUrl)

    const { error } = await runCommand(['domain:delete', domainId])
    expect(error).to.be.undefined
  })
})