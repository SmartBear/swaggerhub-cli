import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const shubUrl = 'https://api.swaggerhub.com'
const forkBody = { owner: 'myorg', name: 'domain-fork', version: '2.0.0' }

describe('valid domain:fork', () => {
  it('runs domain:fork without optional flags', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/domains/org/name/1.0.0/fork', forkBody)
      .reply(201)

    const { stdout, error } = await runCommand(['domain:fork', 'org/name/1.0.0', 'myorg/domain-fork/2.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Forked domain \'org/name/1.0.0\' as \'myorg/domain-fork/2.0.0\'')
  })

  it('sends project and private=true', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/domains/org/name/1.0.0/fork', { ...forkBody, project: 'proj', private: true })
      .reply(201)

    const { stdout, error } = await runCommand([
        'domain:fork', 'org/name/1.0.0', 'myorg/domain-fork/2.0.0',
        '--project', 'proj', '--visibility', 'private'
      ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Forked domain')
  })

  it('sends private=false for public visibility', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/domains/org/name/1.0.0/fork', { ...forkBody, private: false })
      .reply(201)

    const { stdout, error } = await runCommand([
      'domain:fork',
      'org/name/1.0.0',
      'myorg/domain-fork/2.0.0',
      '--visibility',
      'public'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Forked domain')
  })
})

describe('failing domain:fork', () => {
  it('handles 409 from domain:fork', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/domains/org/name/1.0.0/fork', forkBody)
      .reply(409, { code: 409, message: 'Version already exists' })

    const { stdout, error } = await runCommand(['domain:fork', 'org/name/1.0.0', 'myorg/domain-fork/2.0.0'])
    expect(error?.oclif?.exit).to.equal(2)
    expect(stdout).to.contain('Forking domain')
  })
})

describe('invalid domain:fork command', () => {
  it('requires both arguments', async () => {
    const { error } = await runCommand(['domain:fork'])
    expect(error).to.exist
    expect(error?.message).to.contain('Missing 2 required args')
  })

  it('requires a version in the source identifier', async () => {
    const { error } = await runCommand(['domain:fork', 'org/name', 'myorg/domain-fork/2.0.0'])
    expect(error).to.exist
    expect(error?.message).to.contain('Argument must match')
  })

  it('rejects an incomplete target', async () => {
    const { error } = await runCommand(['domain:fork', 'org/name/1.0.0', 'myorg/domain-fork'])
    expect(error).to.exist
    expect(error?.message).to.contain('Argument must match NEW_OWNER/NEW_DOMAIN_NAME/NEW_VERSION format')
  })
})
