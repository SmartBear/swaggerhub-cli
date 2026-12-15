import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import sinon from 'sinon'
import prompts from '../../../src/support/inquirer/prompts.js'
import { stubConfig } from '../../helpers/index.js'
const shubUrl = 'https://api.swaggerhub.com'

describe('valid api:publish', () => {
  it('runs api:publish with identifier', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .put('/apis/org/api/1.0.0/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand(['api:publish', 'org/api/1.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Published API org/api/1.0.0')
  })

  it('runs api:publish with enter \'Yes\' on confirmation', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .put('/apis/org/api/1.0.0/settings/lifecycle', { published: true })
      .reply(424, '{ "code": 424, "message": "conflict detected"}')
    sinon.stub(prompts, 'confirm').returns(Promise.resolve(true))
    nock(`${shubUrl}`)
      .put('/apis/org/api/1.0.0/settings/lifecycle?force=true', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand(['api:publish', 'org/api/1.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Published API org/api/1.0.0')
  })

  it('runs api:publish with force argument', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .put('/apis/org/api/1.0.0/settings/lifecycle?force=true', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand(['api:publish', 'org/api/1.0.0', '--force'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Published API org/api/1.0.0')
  })
})

describe('invalid apis:publish', () => {
  it('runs api:publish with no identifier provided', async () => {
    const { error } = await runCommand(['api:publish'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:publish without version in identifier', async () => {
    const { error } = await runCommand(['api:publish', 'owner/api'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:publish with unrecognised flag', async () => {
    const { error } = await runCommand(['api:publish', 'owner/api/version', '--testing'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:publish with invalid API version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .put('/apis/org/api/1.2.3/settings/lifecycle')
      .reply(404, '{ "code": 404, "message": "Unknown API org/api:1.2.3"}')

    const { error } = await runCommand(['api:publish', 'org/api/1.2.3'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:publish with \'No\' on confirmation and exits with an error code', async () => {
    stubConfig(shubUrl)
    sinon.stub(prompts, 'confirm').returns(Promise.resolve(false))
    nock(`${shubUrl}`)
      .put('/apis/org/api/1.2.3/settings/lifecycle')
      .reply(424, '{ "code": 424, "message": "conflict detected" }')

    const { stdout, error } = await runCommand(['api:publish', 'org/api/1.2.3'])
    expect(error?.oclif?.exit).to.equal(1)
    expect(stdout).to.contain('Publish cancelled. The API was not published.')
    expect(stdout).to.not.contain('Published API')
  })
})
