import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import sinon from 'sinon'
import prompts from '../../../src/support/inquirer/prompts.js'
import { stubConfig } from '../../helpers/index.js'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('valid domain:publish', () => {
  it('runs domain:publish with identifier', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.0.0/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:publish', 'org/domain/1.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Published domain org/domain/1.0.0')
  })

  it('runs domain:publish with \'Yes\' on confirmation', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.0.0/settings/lifecycle', { published: true })
      .reply(424, '{ "code": 424, "message": "conflict detected"}')
    sinon.stub(prompts, 'confirm').returns(Promise.resolve(true))
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.0.0/settings/lifecycle?force=true', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:publish', 'org/domain/1.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Published domain org/domain/1.0.0')
  })

  it('runs domain:publish with force argument', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.0.0/settings/lifecycle?force=true', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:publish', 'org/domain/1.0.0', '--force'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Published domain org/domain/1.0.0')
  })
})

describe('invalid domains:publish', () => {
  it('runs domain:publish with no identifier provided', async () => {
    const { error } = await runCommand(['domain:publish'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:publish without version in identifier', async () => {
    const { error } = await runCommand(['domain:publish', 'owner/domain'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:publish with unrecognised flag', async () => {
    const { error } = await runCommand(['domain:publish', 'owner/domain/version', '--testing'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:publish with invalid domain version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.2.3/settings/lifecycle')
      .reply(404, '{ "code": 404, "message": "Unknown domain org/domain:1.2.3"}')

    const { error } = await runCommand(['domain:publish', 'org/domain/1.2.3'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:publish with \'No\' on confirmation (no retry)', async () => {
    stubConfig(shubUrl)
    sinon.stub(prompts, 'confirm').returns(Promise.resolve(false))
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.2.3/settings/lifecycle')
      .reply(424, '{ "code": 424, "message": "conflict detected" }')

    const { error } = await runCommand(['domain:publish', 'org/domain/1.2.3'])
    expect(error).to.be.undefined
  })

  it('runs domain:publish with non-424 error handled by handleErrors', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.2.3/settings/lifecycle')
      .reply(500, '{ "code": 500, "message": "server error" }')

    const { error } = await runCommand(['domain:publish', 'org/domain/1.2.3'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})
