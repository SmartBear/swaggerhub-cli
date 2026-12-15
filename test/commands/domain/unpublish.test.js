import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('valid domain:unpublish', () => {
  it('runs domain:unpublish with identifier', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.0.0/settings/lifecycle', { published: false })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:unpublish', 'org/domain/1.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Unpublished domain org/domain/1.0.0')
  })
})

describe('invalid domains:unpublish', () => {
  it('runs domain:unpublish with no identifier provided', async () => {
    const { error } = await runCommand(['domain:unpublish'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:unpublish without version in identifier', async () => {
    const { error } = await runCommand(['domain:unpublish', 'owner/domain'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:unpublish with unrecognised flag', async () => {
    const { error } = await runCommand(['domain:unpublish', 'owner/domain/version', '--testing'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:unpublish with invalid domain version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.2.3/settings/lifecycle')
      .reply(404, '{ "code": 404, "message": "Unknown domain org/domain:1.2.3"}')

    const { error } = await runCommand(['domain:unpublish', 'org/domain/1.2.3'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})
