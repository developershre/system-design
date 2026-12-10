import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_eksDefinition: ModuleDefinition = {
  type: 'aws_eks',
  label: 'AWS EKS (Managed K8s)',
  role: 'Managed Kubernetes cluster & worker nodes on AWS',
  simpleAnalogy: 'Like letting AWS run the air-traffic control tower while your pods land cleanly across Availability Zones.',
  purpose:
    'Amazon’s managed Kubernetes control plane running containerized microservices across EC2 Node Groups or serverless Fargate profiles.',
  howItWorks:
    'Schedules Kubernetes Deployments across Multi-AZ VPC subnets with IAM Roles for Service Accounts (IRSA) and Karpenter autoscaling.',
  whenToUse: [
    'Large multi-team Kubernetes workloads deeply integrated with AWS ALB, RDS, and IAM',
    'Running portable Helm charts, service meshes, and stateful operators on AWS',
  ],
  connectsWith: ['AWS Load Balancer (ALB)', 'AWS Private Network (VPC)', 'AWS SQL Database (RDS)'],
  scalingTip:
    'Use Karpenter instead of fixed node groups so right-sized Spot and On-Demand EC2 nodes spin up in under 45 seconds.',
  examples: 'Amazon EKS, EKS Auto Mode, AWS Karpenter',
  column: 2,
  category: 'aws',
  accentClass: 'border-l-blue-600',
  badgeClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  customization: {
    fields: getConfigFieldsForType('aws_eks'),
    schema: getConfigSchemaForModule('aws_eks'),
  },
}
