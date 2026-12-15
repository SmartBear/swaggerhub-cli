import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { faker } from '@faker-js/faker'
import { stubConfig } from '../../helpers/index.js'
const shubUrl = 'https://api.swaggerhub.com'

describe('valid domain:rename', () => {
  const newName = faker.lorem.word().toLowerCase()
  it('runs domain:rename with proper options', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/domains/org/domain/rename', {})
      .query({ newName: newName })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:rename', 'org/domain', newName])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Renamed domain 'org/domain' to '${newName}'`)
  })
})

describe('failing domain:rename', () => {
  const newName = faker.lorem.word().toLowerCase()
  it('Handles domain:rename error status code', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/domains/org/domain/rename', {})
      .query({ newName: newName })
      .reply(403, { error: 'Forbidden', message: 'Access denied' })

    const { stdout, error } = await runCommand(['domain:rename', 'org/domain', newName])
    expect(error?.oclif?.exit).to.equal(2)
    expect(stdout).to.contain('Renaming domain:')
  })
})

describe('invalid domain:rename command', () => {
  it('does not run domain:rename with no parameters', async () => {
    const { error } = await runCommand(['domain:rename'])
    expect(error).to.exist
    expect(error?.message).to.contain('Missing 2 required args')
  })
  it('does not run domain:rename with no parameters exit code 2', async () => {
    const { error } = await runCommand(['domain:rename'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('does not run domain:rename with one parameter', async () => {
    const { error } = await runCommand(['domain:rename', faker.lorem.word()])
    expect(error).to.exist
    expect(error?.message).to.contain('Missing 1 required arg')
  })
  it('does not run domain:rename with one parameter exit code 2', async () => {
    const { error } = await runCommand(['domain:rename', faker.lorem.word()])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('does not run domain:rename with wrong format domain identifier', async () => {
    const { error } = await runCommand(['domain:rename', faker.lorem.word(), faker.lorem.word()])
    expect(error).to.exist
    expect(error?.message).to.contain('Argument must match OWNER/DOMAIN_NAME format')
  })
  it('does not run domain:rename with wrong format domain identifier exit code 2', async () => {
    const { error } = await runCommand(['domain:rename', faker.lorem.word(), faker.lorem.word()])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('does not run domain:rename with wrong new domain name format', async () => {
    const { error } = await runCommand(['domain:rename', 'org/domain', `${faker.lorem.word()}*${faker.lorem.word()}`])
    expect(error).to.exist
    expect(error?.message).to.contain('Argument must match DOMAIN_NEW_NAME format')
  })
  it('does not run domain:rename with wrong new domain name format exit code 2', async () => {
    const { error } = await runCommand(['domain:rename', 'org/domain', `${faker.lorem.word()}*${faker.lorem.word()}`])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('domain:rename with --force', () => {
  const newName = faker.lorem.word().toLowerCase()
  it('passes force query param', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/domains/org/domain/rename', {})
      .query({ newName: newName, force: 'true' })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:rename', 'org/domain', newName, '--force'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Renamed domain 'org/domain' to '${newName}'`)
  })
})
