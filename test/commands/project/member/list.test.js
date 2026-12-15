import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../../helpers/index.js'
const validIdentifier= 'testowner/testproject'
const shubUrl = 'https://test.api.swaggerhub.com'
const membersResponse = {
    'members': [
        {
            'name': 'testuser',
            'type': 'USER',
            'roles': [
                'OWNER',
                'MEMBER'
            ]
        }
    ]
}

describe('valid project:member:list', () => {
    it('runs project:member:list ands finds no members', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`, { reqheaders: { accept: 'application/json' } })
            .get(`/${validIdentifier}/members`)
            .reply(200, { members: [] })

        const { stdout, error } = await runCommand(['project:member:list', validIdentifier])
        expect(error).to.be.undefined
        expect(stdout).to.contain('No members found.')
    })

    it('runs project:member:list and finds one member', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`, { reqheaders: { accept: 'application/json' } })
            .get(`/${validIdentifier}/members`)
            .reply(200, membersResponse)

        const { stdout, error } = await runCommand(['project:member:list', validIdentifier])
        expect(error).to.be.undefined
        expect(stdout).to.contain('testuser   USER')
    })
})

describe('invalid project:list command issues', () => {
    it('runs project:member:list with an no identifier', async () => {
        const { error } = await runCommand(['project:member:list'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('runs project:member:list with an no project name', async () => {
        const { error } = await runCommand(['project:member:list', 'testowner'])
        expect(error?.oclif?.exit).to.equal(2)
    })
})

describe('invalid project:list', () => {
    it('project not found, command fails', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`, { reqheaders: { accept: 'application/json' } })
            .get(`/${validIdentifier}/members`)
            .reply(404, membersResponse)

        const { error } = await runCommand(['project:member:list', 'testowner/testproject'])
        expect(error?.oclif?.exit).to.equal(2)
    })
})

