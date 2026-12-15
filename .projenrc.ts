import { ProjenCdkConstructLibrary } from '@gammarers/projen-projects';
const project = new ProjenCdkConstructLibrary({
  name: 'resource-criteria-validator',
  description:
    'Helpers that validate CDK construct tag criteria and convert a resolved list into AWS tag filters, resource queries, event patterns, and IAM conditions.',
  projenrcTs: true,
  repositoryUrl: 'https://github.com/gammarers-aws-cdk-constructs/resource-criteria-validator.git',
  cdkVersion: '2.232.0',
  devDeps: [
    '@gammarers/projen-projects@^0.9.1',
  ],
  keywords: [
    'aws',
    'cdk',
    'construct',
    'resource',
    'criteria',
  ],
  releaseToNpm: true,
  npmTrustedPublishing: true,
});
project.synth();
