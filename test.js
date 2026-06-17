const PORT = 5000;
const BASE_URL = `http://127.0.0.1:${PORT}/api`;

const log = (msg) => console.log(`[TEST] ${msg}`);
const logSuccess = (msg) => console.log(`\x1b[32m[PASS] ${msg}\x1b[0m`);
const logError = (msg) => console.error(`\x1b[31m[FAIL] ${msg}\x1b[0m`);

async function runTests() {
  log('Starting Integration Tests...');

  let userAToken = '';
  let userBToken = '';
  let note1Id = '';
  let note2Id = '';
  let note3Id = '';

  const userAEmail = `userA_${Date.now()}@example.com`;
  const userBEmail = `userB_${Date.now()}@example.com`;

  try {
    // 1. Register User A
    log('Registering User A...');
    const registerARes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'User A',
        email: userAEmail,
        password: 'password123',
      }),
    });
    const registerAData = await registerARes.json();
    if (!registerAData.success) throw new Error(`Registration failed: ${registerAData.error}`);
    userAToken = registerAData.data.token;
    logSuccess('User A registered successfully.');

    // 2. Login User A
    log('Logging in User A...');
    const loginARes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: userAEmail,
        password: 'password123',
      }),
    });
    const loginAData = await loginARes.json();
    if (!loginAData.success) throw new Error(`Login failed: ${loginAData.error}`);
    logSuccess('User A logged in successfully.');

    // 3. Register User B
    log('Registering User B...');
    const registerBRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'User B',
        email: userBEmail,
        password: 'password456',
      }),
    });
    const registerBData = await registerBRes.json();
    if (!registerBData.success) throw new Error(`Registration B failed: ${registerBData.error}`);
    userBToken = registerBData.data.token;
    logSuccess('User B registered successfully.');

    // 4. Create Note 1 (User A)
    log('Creating Note 1 for User A...');
    const createNote1Res = await fetch(`${BASE_URL}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({
        title: 'User A Note 1',
        content: 'This is the first note by User A.',
      }),
    });
    const createNote1Data = await createNote1Res.json();
    if (!createNote1Data.success) throw new Error(`Create Note 1 failed: ${createNote1Data.error}`);
    note1Id = createNote1Data.data._id;
    logSuccess(`Note 1 created with ID: ${note1Id}`);

    // 5. Create Note 2 (User A)
    log('Creating Note 2 for User A...');
    const createNote2Res = await fetch(`${BASE_URL}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({
        title: 'User A Note 2',
        content: 'This is the second note by User A.',
      }),
    });
    const createNote2Data = await createNote2Res.json();
    if (!createNote2Data.success) throw new Error(`Create Note 2 failed: ${createNote2Data.error}`);
    note2Id = createNote2Data.data._id;
    logSuccess(`Note 2 created with ID: ${note2Id}`);

    // 6. Create Note 3 (User B)
    log('Creating Note 3 for User B...');
    const createNote3Res = await fetch(`${BASE_URL}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`,
      },
      body: JSON.stringify({
        title: 'User B Note 3',
        content: 'This is the note by User B.',
      }),
    });
    const createNote3Data = await createNote3Res.json();
    if (!createNote3Data.success) throw new Error(`Create Note 3 failed: ${createNote3Data.error}`);
    note3Id = createNote3Data.data._id;
    logSuccess(`Note 3 created with ID: ${note3Id}`);

    // 7. Get All Notes for User A
    log('Fetching all active notes for User A...');
    const getNotesARes = await fetch(`${BASE_URL}/notes`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const getNotesAData = await getNotesARes.json();
    if (!getNotesAData.success) throw new Error(`Get Notes A failed: ${getNotesAData.error}`);
    if (getNotesAData.count !== 2) throw new Error(`Expected 2 active notes, got ${getNotesAData.count}`);
    logSuccess(`Successfully retrieved 2 active notes for User A.`);

    // 8. Get Single Note (Note 1) and Verify User Populated (Vice Versa Populate)
    log('Fetching Note 1 details (should populate User)...');
    const getSingleNoteRes = await fetch(`${BASE_URL}/notes/${note1Id}`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const getSingleNoteData = await getSingleNoteRes.json();
    if (!getSingleNoteData.success) throw new Error(`Get Single Note failed: ${getSingleNoteData.error}`);
    const noteOwner = getSingleNoteData.data.user;
    if (!noteOwner || typeof noteOwner !== 'object' || !noteOwner.name) {
      throw new Error(`Mongoose populate failed to populate user details. Owner is: ${JSON.stringify(noteOwner)}`);
    }
    logSuccess(`Note 1 retrieved successfully. Owner name populated: ${noteOwner.name}`);

    // 9. Fetch Profile with Populated Notes (User with Notes Populate)
    log('Fetching User A profile (should populate Notes)...');
    const getProfileRes = await fetch(`${BASE_URL}/auth/profile`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const getProfileData = await getProfileRes.json();
    if (!getProfileData.success) throw new Error(`Get Profile failed: ${getProfileData.error}`);
    const userNotes = getProfileData.data.notes;
    if (!userNotes || !Array.isArray(userNotes) || userNotes.length === 0) {
      throw new Error(`Mongoose virtual populate failed to populate user notes: ${JSON.stringify(userNotes)}`);
    }
    logSuccess(`User profile retrieved. Successfully populated ${userNotes.length} notes on user profile.`);

    // 10. Access Control: User B tries to fetch User A's Note 1
    log("User B trying to access User A's Note 1 (should fail with 403)...");
    const getNoteAuthRes = await fetch(`${BASE_URL}/notes/${note1Id}`, {
      headers: { Authorization: `Bearer ${userBToken}` },
    });
    const getNoteAuthData = await getNoteAuthRes.json();
    if (getNoteAuthRes.status !== 403 && getNoteAuthRes.status !== 404) {
      throw new Error(`Expected 403/404 for unauthorized note access, got ${getNoteAuthRes.status}`);
    }
    logSuccess(`Access check passed. Status code: ${getNoteAuthRes.status}`);

    // 11. Access Control: User B tries to update User A's Note 1
    log("User B trying to update User A's Note 1 (should fail)...");
    const updateNoteAuthRes = await fetch(`${BASE_URL}/notes/${note1Id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`,
      },
      body: JSON.stringify({ title: 'Hacked title' }),
    });
    if (updateNoteAuthRes.status !== 403 && updateNoteAuthRes.status !== 404) {
      throw new Error(`Expected 403/404 for unauthorized note update, got ${updateNoteAuthRes.status}`);
    }
    logSuccess('Update check passed. Unauthorized update rejected.');

    // 12. Update Note 1
    log('Updating Note 1 title...');
    const updateNote1Res = await fetch(`${BASE_URL}/notes/${note1Id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({
        title: 'User A Note 1 Updated',
        content: 'This note was updated.',
      }),
    });
    const updateNote1Data = await updateNote1Res.json();
    if (!updateNote1Data.success) throw new Error(`Update Note 1 failed: ${updateNote1Data.error}`);
    if (updateNote1Data.data.title !== 'User A Note 1 Updated') throw new Error('Update title check failed.');
    logSuccess('Note 1 updated successfully.');

    // 13. Archive Note 2
    log('Archiving Note 2...');
    const archiveRes = await fetch(`${BASE_URL}/notes/${note2Id}/archive`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const archiveData = await archiveRes.json();
    if (!archiveData.success) throw new Error(`Archive failed: ${archiveData.error}`);
    logSuccess('Note 2 archived successfully.');

    // 14. Check active notes for A (should be 1 active note)
    log('Checking active notes for User A (expecting 1)...');
    const getActiveNotesRes = await fetch(`${BASE_URL}/notes`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const getActiveNotesData = await getActiveNotesRes.json();
    if (getActiveNotesData.count !== 1) {
      throw new Error(`Expected 1 active note, got ${getActiveNotesData.count}`);
    }
    logSuccess('Active notes count is correct (1).');

    // 15. Check archived notes for A (should be 1 archived note)
    log('Checking archived notes for User A (expecting 1)...');
    const getArchivedNotesRes = await fetch(`${BASE_URL}/notes?archived=true`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const getArchivedNotesData = await getArchivedNotesRes.json();
    if (getArchivedNotesData.count !== 1) {
      throw new Error(`Expected 1 archived note, got ${getArchivedNotesData.count}`);
    }
    logSuccess('Archived notes count is correct (1).');

    // 16. Soft-delete Note 1
    log('Soft-deleting Note 1 (moving to trash)...');
    const deleteRes = await fetch(`${BASE_URL}/notes/${note1Id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const deleteData = await deleteRes.json();
    if (!deleteData.success) throw new Error(`Soft-delete failed: ${deleteData.error}`);
    logSuccess('Note 1 soft-deleted successfully.');

    // 17. Verify Note 1 is not returned in active notes
    log('Checking active notes again (expecting 0 since 1 archived, 1 soft-deleted)...');
    const getActiveNotesRes2 = await fetch(`${BASE_URL}/notes`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const getActiveNotesData2 = await getActiveNotesRes2.json();
    if (getActiveNotesData2.count !== 0) {
      throw new Error(`Expected 0 active notes, got ${getActiveNotesData2.count}`);
    }
    logSuccess('Active notes count is correct (0).');

    // 18. Verify Note 1 is in deleted folder (trash)
    log('Checking deleted (trash) notes for User A (expecting 1)...');
    const getDeletedNotesRes = await fetch(`${BASE_URL}/notes?deleted=true`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const getDeletedNotesData = await getDeletedNotesRes.json();
    if (getDeletedNotesData.count !== 1) {
      throw new Error(`Expected 1 deleted note, got ${getDeletedNotesData.count}`);
    }
    logSuccess('Deleted notes count is correct (1).');

    // 19. Restore Note 1
    log('Restoring Note 1 from trash...');
    const restoreRes = await fetch(`${BASE_URL}/notes/${note1Id}/restore`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const restoreData = await restoreRes.json();
    if (!restoreData.success) throw new Error(`Restore failed: ${restoreData.error}`);
    logSuccess('Note 1 restored successfully.');

    // 20. Check active notes after restore (expecting 1)
    log('Checking active notes after restore (expecting 1)...');
    const getActiveNotesRes3 = await fetch(`${BASE_URL}/notes`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const getActiveNotesData3 = await getActiveNotesRes3.json();
    if (getActiveNotesData3.count !== 1) {
      throw new Error(`Expected 1 active note after restore, got ${getActiveNotesData3.count}`);
    }
    logSuccess('Active notes count after restore is correct (1).');

    // 21. Delete Note 1 permanently
    log('Permanently deleting Note 1...');
    const permanentDeleteRes = await fetch(`${BASE_URL}/notes/${note1Id}/permanent`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    const permanentDeleteData = await permanentDeleteRes.json();
    if (!permanentDeleteData.success) throw new Error(`Permanent delete failed: ${permanentDeleteData.error}`);
    logSuccess('Note 1 permanently deleted.');

    // 22. Verify Note 1 is completely gone
    log('Trying to fetch permanently deleted Note 1 (expecting 404)...');
    const getDeletedSingleRes = await fetch(`${BASE_URL}/notes/${note1Id}`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    if (getDeletedSingleRes.status !== 404) {
      throw new Error(`Expected 404 for deleted note, got ${getDeletedSingleRes.status}`);
    }
    logSuccess('Fetch check passed (404 received).');

    console.log('\n\x1b[32m[SUCCESS] ALL TESTS PASSED SUCCESSFULLY!\x1b[0m');
  } catch (error) {
    logError(`Test suite failed: ${error.message}`);
    process.exit(1);
  }
}

runTests();
