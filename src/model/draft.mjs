let openDatabase;

function database() {
  if (!openDatabase) {
    openDatabase = new Promise((resolve, reject) => {
      const request = indexedDB.open('kjv-theme-studio', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('drafts');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch(error => {
      openDatabase = undefined;
      throw error;
    });
  }
  return openDatabase;
}

export async function loadDraft() {
  const db = await database();
  return new Promise((resolve, reject) => {
    const request = db.transaction('drafts').objectStore('drafts').get('current');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveDraft(draft) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('drafts', 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    transaction.objectStore('drafts').put(draft, 'current');
  });
}
