import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import sinon from 'sinon'
import prompts from '../../../src/support/inquirer/prompts.js'
import { stubConfig } from '../../helpers/index.js'
const apiId = 'org/api'
const apiVersionId = 'org/api/1.0.0'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('valid api:delete', () => {
  it('runs api:delete on API version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .delete('/org/api/1.0.0')
      .reply(200)

    const { stdout, error } = await runCommand(['api:delete', apiVersionId])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Deleted version 1.0.0 of API '${apiId}'`)
  })

  it('runs api:delete on API defintion', async () => {
    stubConfig(shubUrl)
    sinon.stub(prompts, 'confirm').returns(Promise.resolve(true))
    nock(`${shubUrl}/apis`)
      .delete('/org/api')
      .reply(200)

    const { stdout, error } = await runCommand(['api:delete', apiId])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Deleted API '${apiId}'`)
  })

  it('runs api:delete on API, enter \'No\' on confirmation', async () => {
    stubConfig(shubUrl)
    sinon.stub(prompts, 'confirm').returns(Promise.resolve(false))

    const { error } = await runCommand(['api:delete', apiId])
    expect(error).to.be.undefined
  })

  it('runs api:delete on API defintion with -f flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .delete('/org/api')
      .reply(200)

    const { stdout, error } = await runCommand(['api:delete', apiId, '-f'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Deleted API '${apiId}'`)
  })

  it('runs api:delete on API defintion with --force flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .delete('/org/api')
      .reply(200)

    const { stdout, error } = await runCommand(['api:delete', apiId, '--force'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Deleted API '${apiId}'`)
  })
})

describe('invalid api:delete command issues', () => {
  it('runs api:delete with no identifier provided', async () => {
    const { error } = await runCommand(['api:delete'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:delete with only org identifier provided', async () => {
    const { error } = await runCommand(['api:delete', 'owner'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})


describe('api:delete error responses', () => {
  it('runs api:delete with API that does not exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .delete('/org/api')
      .reply(404, `{ "code": 404, "message": "Unknown API ${apiId}"}`)

    const { error } = await runCommand(['api:delete', apiId, '-f'])
    expect(error.message).to.contain(`Unknown API ${apiId}`)
  })
})
