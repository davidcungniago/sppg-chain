import {id} from 'ethers';
import type {ApprovalView} from './api';

export const institutionNames = ['BGN', 'Pemda', 'Inspektorat', 'Kemendikdasmen'];
const quorumActions = new Set([id('REGISTER'), id('PROJECT_PROPOSAL')]);

export function approvalThreshold(request: Pick<ApprovalView, 'action' | 'required' | 'minimumApprovals'>): number {
  if (request.minimumApprovals !== undefined) return request.minimumApprovals;
  // Earlier deployments use a fixed three-institution mask for these actions.
  if (request.required === 15 && quorumActions.has(request.action)) return 3;
  return institutionNames.filter((_, index) => request.required & (1 << index)).length;
}
