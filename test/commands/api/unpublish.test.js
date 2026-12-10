import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'

const shubUrl = 'https://test-api.swaggerhub.com'

describe('valid api:unpublish', () => {
  it('runs api:unpublish with identifier', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .put('/org/api/1.0.0/settings/lifecycle', { published: false })
      .reply(200)

    const { stdout, error } = await runCommand(['api:unpublish', 'org/api/1.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Unpublished API org/api/1.0.0')
  })
})

describe('invalid apis:unpublish', () => {
  it('runs api:unpublish with no identifier provided', async () => {
    const { error } = await runCommand(['api:unpublish'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:unpublish without version in identifier', async () => {
    const { error } = await runCommand(['api:unpublish', 'owner/api'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:unpublish with unrecognised flag', async () => {
    const { error } = await runCommand(['api:unpublish', 'owner/api/version', '--testing'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:unpublish with invalid API version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .put('/org/api/1.2.3/settings/lifecycle')
      .reply(404, '{ "code": 404, "message": "Unknown API org/api:1.2.3"}')

    const { error } = await runCommand(['api:unpublish', 'org/api/1.2.3'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})
