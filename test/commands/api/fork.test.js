import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'

const shubUrl = 'https://api.swaggerhub.com'
const forkBody = { owner: 'myorg', name: 'api-fork', version: '2.0.0' }

describe('valid api:fork', () => {
  beforeEach(() => stubConfig(shubUrl))

  it('runs api:fork without optional flags', async () => {
    nock(`${shubUrl}`)
      .post('/apis/org/name/1.0.0/fork', forkBody)
      .reply(201)

    const { stdout, error } = await runCommand(['api:fork', 'org/name/1.0.0', 'myorg/api-fork/2.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Forked API \'org/name/1.0.0\' as \'myorg/api-fork/2.0.0\'')
  })

  it('sends project and private=true', async () => {
    nock(`${shubUrl}`)
      .post('/apis/org/name/1.0.0/fork', { ...forkBody, project: 'proj', private: true })
      .reply(201)

    const { stdout, error } = await runCommand(
      ['api:fork', 'org/name/1.0.0', 'myorg/api-fork/2.0.0', '--project', 'proj', '--visibility', 'private']
    )
    expect(error).to.be.undefined
    expect(stdout).to.contain('Forked API')
  })

  it('sends private=false for public visibility', async () => {
    nock(`${shubUrl}`)
      .post('/apis/org/name/1.0.0/fork', { ...forkBody, private: false })
      .reply(201)

    const { stdout, error } = await runCommand(
      ['api:fork', 'org/name/1.0.0', 'myorg/api-fork/2.0.0', '--visibility', 'public']
    )
    expect(error).to.be.undefined
    expect(stdout).to.contain('Forked API')
  })
})

describe('failing api:fork', () => {
  it('handles 409 from api:fork', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/apis/org/name/1.0.0/fork', forkBody)
      .reply(409, { code: 409, message: 'Version already exists' })

    const { stdout, error } = await runCommand(['api:fork', 'org/name/1.0.0', 'myorg/api-fork/2.0.0'])
    expect(error?.oclif?.exit).to.equal(2)
    expect(stdout).to.contain('Forking API')
  })
})

describe('invalid api:fork command', () => {
  it('requires both arguments', async () => {
    const { error } = await runCommand(['api:fork'])
    expect(error?.message).to.contain('Missing 2 required args')
  })

  it('requires a version in the source identifier', async () => {
    const { error } = await runCommand(['api:fork', 'org/name', 'myorg/api-fork/2.0.0'])
    expect(error?.message).to.contain('Argument must match')
  })

  it('rejects an incomplete target', async () => {
    const { error } = await runCommand(['api:fork', 'org/name/1.0.0', 'myorg/api-fork'])
    expect(error?.message).to.contain('Argument must match NEW_OWNER/NEW_API_NAME/NEW_VERSION format')
  })
})
