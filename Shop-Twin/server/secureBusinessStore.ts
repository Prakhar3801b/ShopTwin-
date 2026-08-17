import { db } from "./db";

export interface KnowledgeDocument {
  id: string;
  businessId: string;
  title: string;
  text: string;
  embedding?: number[];
  scope: "operations" | "financial" | "relationship";
  requiresOwner: boolean;
  sourceType: string;
  sourceId: string;
  updatedAt: string;
}

export async function upsertKnowledgeDocuments(documents: KnowledgeDocument[]) {
  if (documents.length === 0) {
    return;
  }

  const batch = db.batch();
  for (const doc of documents) {
    const docRef = db
      .collection("businesses")
      .doc(doc.businessId)
      .collection("knowledgeDocuments")
      .doc(doc.id);
    batch.set(docRef, doc, { merge: true });
  }
  await batch.commit();
}

export async function listKnowledgeDocuments(businessId: string): Promise<KnowledgeDocument[]> {
  const snapshot = await db
    .collection("businesses")
    .doc(businessId)
    .collection("knowledgeDocuments")
    .get();

  const docs: KnowledgeDocument[] = [];
  snapshot.forEach((docSnap) => {
    docs.push(docSnap.data() as KnowledgeDocument);
  });
  return docs;
}
