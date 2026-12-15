import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const shubUrl = 'https://api.swaggerhub.com'

describe('valid domain:clone', () => {
  it('runs domain:clone without visibility', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/domains/org/name/1.0.0/clone', { version: '1.0.1' })
      .reply(201)

    const { stdout, error } = await runCommand(['domain:clone', 'org/name/1.0.0', '1.0.1'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('as version 1.0.1')
  })

  it('sends private=false for public visibility', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/domains/org/name/1.0.0/clone', { version: '1.0.1', private: false })
      .reply(201)

    const { stdout, error } = await runCommand(['domain:clone', 'org/name/1.0.0', '1.0.1', '--visibility', 'public'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('as version 1.0.1')
  })
})

describe('failing domain:clone', () => {
  it('handles 409 from domain:clone', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/domains/org/name/1.0.0/clone', { version: '1.0.1' })
      .reply(409, { code: 409, message: 'Version already exists' })

    const { stdout, error } = await runCommand(['domain:clone', 'org/name/1.0.0', '1.0.1'])
    expect(error?.oclif?.exit).to.equal(2)
    expect(stdout).to.contain('Cloning domain')
  })
})

describe('invalid domain:clone command', () => {
  it('requires both arguments', async () => {
    const { error } = await runCommand(['domain:clone'])
    expect(error).to.exist
    expect(error?.message).to.contain('Missing 2 required args')
  })

  it('requires a version in the source identifier', async () => {
    const { error } = await runCommand(['domain:clone', 'org/name', '1.0.1'])
    expect(error).to.exist
    expect(error?.message).to.contain('Argument must match')
  })

  it('rejects an invalid new version', async () => {
    const { error } = await runCommand(['domain:clone', 'org/name/1.0.0', 'bad*version'])
    expect(error).to.exist
    expect(error?.message).to.contain('Argument must match NEW_VERSION format')
  })
})
