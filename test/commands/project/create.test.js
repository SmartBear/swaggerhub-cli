import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const validIdentifier = 'testowner/testproject'
const validOwner = 'testowner'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('invalid project:create command issues', () => {
    it('runs project:create with no identifier provided', async () => {
        const { error } = await runCommand(['project:create'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('runs project:create with no project name specified', async () => {
        const { error } = await runCommand(['project:create', 'invalid'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('runs project:create with invalid flag', async () => {
        const { error } = await runCommand(['project:create', `${validIdentifier}`, '-f "not a valid flag"'])
        expect(error?.oclif?.exit).to.equal(2)
    })
})

describe('valid project:create',
    () => {
        it('runs project:create with no flags', async () => {
            stubConfig(shubUrl)
            nock(`${shubUrl}/projects`)
                .post(`/${validOwner}`)
                .matchHeader('Content-Type', 'application/json')
                .reply(201)

            const { stdout, error } = await runCommand(['project:create', `${validIdentifier}`])
            expect(error).to.be.undefined
            expect(stdout).to.contain('Created project \'testowner/testproject\'')
        })

        it('runs project:create with --apis flags', async () => {
            stubConfig(shubUrl)
            nock(`${shubUrl}/projects`)
                .post(`/${validOwner}`)
                .matchHeader('Content-Type', 'application/json')
                .reply(201)

            const { stdout, error } = await runCommand(['project:create', `${validIdentifier}`, '--apis=testapi1,testapi2'])
            expect(error).to.be.undefined
            expect(stdout).to.contain('Created project \'testowner/testproject\'')
        })

        it('runs project:create with --apis flags with whitespace characters', async () => {
            stubConfig(shubUrl)
            nock(`${shubUrl}/projects`)
                .post(`/${validOwner}`)
                .matchHeader('Content-Type', 'application/json')
                .reply(201)

            const { stdout, error } = await runCommand(['project:create', `${validIdentifier}`, '--apis="testapi1, testapi2,     testapi3"'])
            expect(error).to.be.undefined
            expect(stdout).to.contain('Created project \'testowner/testproject\'')
        })

        it('runs project:create with --domains flags with whitespace characters', async () => {
            stubConfig(shubUrl)
            nock(`${shubUrl}/projects`)
                .post(`/${validOwner}`)
                .matchHeader('Content-Type', 'application/json')
                .reply(201)

            const { stdout, error } = await runCommand(['project:create', `${validIdentifier}`, '--domains="testdomain1,  testdomain2,        testdomain3"'])
            expect(error).to.be.undefined
            expect(stdout).to.contain('Created project \'testowner/testproject\'')
        })

        it('runs project:create with --domains flags', async () => {
            stubConfig(shubUrl)
            nock(`${shubUrl}/projects`)
                .post(`/${validOwner}`)
                .matchHeader('Content-Type', 'application/json')
                .reply(201)

            const { stdout, error } = await runCommand(['project:create', `${validIdentifier}`, '--domains=testdomain1,testdomain2'])
            expect(error).to.be.undefined
            expect(stdout).to.contain('Created project \'testowner/testproject\'')
        })

        it('runs project:create with --description flag', async () => {
            stubConfig(shubUrl)
            nock(`${shubUrl}/projects`)
                .post(`/${validOwner}`)
                .matchHeader('Content-Type', 'application/json')
                .reply(201)

            const { stdout, error } = await runCommand(['project:create', `${validIdentifier}`, '--description="test project description"'])
            expect(error).to.be.undefined
            expect(stdout).to.contain('Created project \'testowner/testproject\'')
        })

        it('runs project:create with all valid flags', async () => {
            stubConfig(shubUrl)
            nock(`${shubUrl}/projects`)
                .post(`/${validOwner}`)
                .matchHeader('Content-Type', 'application/json')
                .reply(201)

            const { stdout, error } = await runCommand([
                'project:create',
                `${validIdentifier}`,
                '--description="test project description"',
                '--domains=testdomain1,testdomain2',
                '--apis=testapi1,testapi2'
            ])
            expect(error).to.be.undefined
            expect(stdout).to.contain('Created project \'testowner/testproject\'')
        })
    })

describe('invalid project:create', () => {
    it('runs project:create with project name conflict', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .post(`/${validOwner}`)
            .matchHeader('Content-Type', 'application/json')
            .reply(409, { message: 'Project \'testproject\' already exists' })

        const { error } = await runCommand(['project:create', `${validIdentifier}`])
        expect(error).to.exist
        expect(error.message).to.contain('Project \'testproject\' already exists')
    })

    it('runs project:create with an owner that doesn\'t exist', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .post(`/${validOwner}`)
            .reply(404, { message: 'Unknown owner \'testowner\'' })

        const { error } = await runCommand(['project:create', `${validIdentifier}`])
        expect(error).to.exist
        expect(error.message).to.equal('Unknown owner \'testowner\'')
    })
})
