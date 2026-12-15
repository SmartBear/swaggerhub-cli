import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { faker } from '@faker-js/faker'
import { stubConfig } from '../../helpers/index.js'
const shubUrl = 'https://api.swaggerhub.com'

describe('valid api:rename', () => {
  const newName = faker.lorem.word().toLowerCase()
  it('runs api:rename with proper options', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/apis/org/api/rename', {})
      .query({ newName: newName })
      .reply(200)

    const { stdout, error } = await runCommand(['api:rename', 'org/api', newName])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Renamed API 'org/api' to '${newName}'`)
  })
})

describe('failing api:rename', () => {
  const newName = faker.lorem.word().toLowerCase()
  it('Handles api:rename error status code', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .post('/apis/org/api/rename', {})
      .query({ newName: newName })
      .reply(403, { error: 'Forbidden', message: 'Access denied' })

    const { stdout, error } = await runCommand(['api:rename', 'org/api', newName])
    expect(error?.oclif?.exit).to.equal(2)
    expect(stdout).to.contain('Renaming API:')
  })
})

describe('invalid api:rename command', () => {
  it('does not run api:rename with no parameters', async () => {
    const { error } = await runCommand(['api:rename'])
    expect(error.message).to.contain('Missing 2 required args')
  })
  it('does not run api:rename with no parameters exit code 2', async () => {
    const { error } = await runCommand(['api:rename'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('does not run api:rename with one parameter', async () => {
    const { error } = await runCommand(['api:rename', faker.lorem.word()])
    expect(error.message).to.contain('Missing 1 required arg')
  })
  it('does not run api:rename with one parameter exit code 2', async () => {
    const { error } = await runCommand(['api:rename', faker.lorem.word()])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('does not run api:rename with wrong format api identifier', async () => {
    const { error } = await runCommand(['api:rename', faker.lorem.word(), faker.lorem.word()])
    expect(error.message).to.contain('Argument must match OWNER/API_NAME format')
  })
  it('does not run api:rename with wrong format api identifier exit code 2', async () => {
    const { error } = await runCommand(['api:rename', faker.lorem.word(), faker.lorem.word()])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('does not run api:rename with wrong new api name format', async () => {
    const { error } = await runCommand(['api:rename', 'org/api', `${faker.lorem.word()}*${faker.lorem.word()}`])
    expect(error.message).to.contain('Argument must match API_NEW_NAME format')
  })
  it('does not run api:rename with wrong new api name format exit code 2', async () => {
    const { error } = await runCommand(['api:rename', 'org/api', `${faker.lorem.word()}*${faker.lorem.word()}`])
    expect(error?.oclif?.exit).to.equal(2)
  })
})