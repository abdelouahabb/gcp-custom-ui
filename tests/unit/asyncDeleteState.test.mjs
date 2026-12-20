import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseGcpOperationConflict,
  isGcpDeletingStatus,
  isGcpBusyStatus,
} from '../../src/hooks/useAsyncDeleteState.js';

test('parseGcpOperationConflict: detects exact GKE incompatible operation message and extracts operationId', () => {
  const gkeErr =
    'Cluster is running incompatible operation operation-1797792523802-3df16570-06d4-4e10-8c79-b5a58477632c.';
  const result = parseGcpOperationConflict(gkeErr);

  assert.equal(result.isIncompatibleOp, true);
  assert.equal(
    result.operationId,
    'operation-1797792523802-3df16570-06d4-4e10-8c79-b5a58477632c'
  );
  assert.equal(result.isAlreadyDeleting, false);
  assert.ok(
    result.friendlyMessage.includes(
      'operation-1797792523802-3df16570-06d4-4e10-8c79-b5a58477632c'
    ),
    'friendlyMessage should include the extracted operationId'
  );
});

test('parseGcpOperationConflict: detects already being deleted and STOPPING / PENDING_DELETE states', () => {
  const alreadyDel = parseGcpOperationConflict(
    'Resource cluster-prod is already being deleted (operation-99887766-abcd).'
  );
  assert.equal(alreadyDel.isIncompatibleOp, true);
  assert.equal(alreadyDel.isAlreadyDeleting, true);
  assert.equal(alreadyDel.operationId, 'operation-99887766-abcd');
  assert.match(alreadyDel.friendlyMessage, /already being deleted/i);

  const stopping = parseGcpOperationConflict(
    'Cannot mutate cluster while in STOPPING state'
  );
  assert.equal(stopping.isIncompatibleOp, true);
  assert.equal(stopping.isAlreadyDeleting, true);
  assert.equal(stopping.operationId, null);
  assert.ok(stopping.friendlyMessage.length > 0);

  const pendingDelete = parseGcpOperationConflict(
    'Instance is in PENDING_DELETE and cannot be modified'
  );
  assert.equal(pendingDelete.isIncompatibleOp, true);
  assert.equal(pendingDelete.isAlreadyDeleting, true);
});

test('parseGcpOperationConflict: detects active operation and HTTP 409 Axios errors', () => {
  const activeOp = parseGcpOperationConflict(
    'Instance already has an active operation on projects/p1/locations/us-central1/operations/op-4242-xyz'
  );
  assert.equal(activeOp.isIncompatibleOp, true);
  assert.equal(activeOp.isAlreadyDeleting, false);
  assert.equal(activeOp.operationId, 'op-4242-xyz');

  const axios409 = parseGcpOperationConflict({
    response: {
      status: 409,
      data: {
        error: {
          code: 409,
          message:
            'Cluster is running incompatible operation operation-1797792523802-3df16570-06d4-4e10-8c79-b5a58477632c.',
        },
      },
    },
  });
  assert.equal(axios409.isIncompatibleOp, true);
  assert.equal(
    axios409.operationId,
    'operation-1797792523802-3df16570-06d4-4e10-8c79-b5a58477632c'
  );

  const bare409 = parseGcpOperationConflict({
    response: { status: 409, data: {} },
  });
  assert.equal(bare409.isIncompatibleOp, true);
  assert.equal(bare409.isAlreadyDeleting, false);
  assert.equal(bare409.operationId, null);
  assert.match(bare409.friendlyMessage, /409|active operation/i);
});

test('parseGcpOperationConflict: returns non-conflict for unrelated errors and empty inputs', () => {
  for (const input of [
    null,
    undefined,
    '',
    'Permission container.clusters.delete denied on resource',
    { response: { status: 403, data: { error: 'Forbidden' } } },
    new Error('Network timeout'),
  ]) {
    const res = parseGcpOperationConflict(input);
    assert.equal(res.isIncompatibleOp, false);
    assert.equal(res.isAlreadyDeleting, false);
    assert.equal(res.operationId, null);
    assert.equal(res.friendlyMessage, '');
  }
});

test('isGcpDeletingStatus: matches all deleting statuses case-insensitively', () => {
  const deletingStatuses = [
    'STOPPING',
    'DELETING',
    'TERMINATING',
    'PENDING_DELETE',
    'PENDING_DELETION',
    'SHUTTING_DOWN',
    'stopping',
    '  deleting  ',
    'pending_delete',
  ];
  for (const s of deletingStatuses) {
    assert.equal(isGcpDeletingStatus(s), true, `Expected true for "${s}"`);
  }

  const nonDeletingStatuses = [
    'RUNNING',
    'READY',
    'PROVISIONING',
    'RECONCILING',
    'UPDATING',
    'STOPPED',
    'ACTIVE',
    '',
    null,
    undefined,
  ];
  for (const s of nonDeletingStatuses) {
    assert.equal(isGcpDeletingStatus(s), false, `Expected false for "${s}"`);
  }
});

test('isGcpBusyStatus: matches all busy statuses case-insensitively', () => {
  const busyStatuses = [
    'PROVISIONING',
    'RECONCILING',
    'UPDATING',
    'CREATING',
    'REPAIRING',
    'STAGING',
    'STOPPING',
    'DELETING',
    'provisioning',
    '  reconciling ',
  ];
  for (const s of busyStatuses) {
    assert.equal(isGcpBusyStatus(s), true, `Expected true for "${s}"`);
  }

  const idleStatuses = [
    'RUNNING',
    'READY',
    'ACTIVE',
    'STOPPED',
    'TERMINATED',
    'SUSPENDED',
    '',
    null,
    undefined,
  ];
  for (const s of idleStatuses) {
    assert.equal(isGcpBusyStatus(s), false, `Expected false for "${s}"`);
  }
});
