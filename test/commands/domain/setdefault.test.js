import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('valid domain:setdefault', () => {
  it('runs domain:setdefault with identifier', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '2.0.0' })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:setdefault', 'org/domain/2.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Default version of org/domain set to 2.0.0')
  })
})

describe('invalid domain:setdefault', () => {
  it('runs domain:setdefault with no identifier provided', async () => {
    const { error } = await runCommand(['domain:setdefault'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:setdefault without version in identifier', async () => {
    const { error } = await runCommand(['domain:setdefault', 'owner/domain'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:setdefault with unrecognised flag', async () => {
    const { error } = await runCommand(['domain:setdefault', 'owner/domain/version', '--testing'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:setdefault with invalid domain version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '1.2.3' })
      .reply(404, '{ "code": 404, "message": "Unknown domain org/domain:1.2.3"}')

    const { error } = await runCommand(['domain:setdefault', 'org/domain/1.2.3'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})
