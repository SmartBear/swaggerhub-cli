import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'

const shubUrl = 'https://test-api.swaggerhub.com'

describe('valid api:setdefault', () => {
  it('runs api:setdefault with identifier', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '2.0.0' })
      .reply(200)

    const { stdout, error } = await runCommand(['api:setdefault', 'org/api/2.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Default version of org/api set to 2.0.0')
  })
})

describe('invalid apis:setdefault', () => {
  it('runs api:setdefault with no identifier provided', async () => {
    const { error } = await runCommand(['api:setdefault'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:setdefault without version in identifier', async () => {
    const { error } = await runCommand(['api:setdefault', 'owner/api'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:setdefault with unrecognised flag', async () => {
    const { error } = await runCommand(['api:setdefault', 'owner/api/version', '--testing'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:setdefault with invalid API version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '1.2.3' })
      .reply(404, '{ "code": 404, "message": "Unknown API org/api:1.2.3"}')

    const { error } = await runCommand(['api:setdefault', 'org/api/1.2.3'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})
