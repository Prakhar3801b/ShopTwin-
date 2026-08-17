import express from "express";
import { db } from "./db";
import { requireOwnerRequest } from "./ownerAccess";

export const router = express.Router();

function getBusinessId(req: express.Request): string {
  const headerId = req.headers["x-business-id"];
  if (typeof headerId === "string" && headerId) {
    return headerId;
  }
  return "default-business";
}

// 1. PROFILE
router.get("/profile", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const doc = await db.collection("businesses").doc(businessId).get();
    if (!doc.exists) {
      return res.json({});
    }
    return res.json(doc.data());
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.patch("/profile", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const updates = req.body;
    await db.collection("businesses").doc(businessId).set(updates, { merge: true });
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 2. PRODUCTS
router.get("/products", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const snapshot = await db.collection("businesses").doc(businessId).collection("products").get();
    const list: any[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return res.json(list);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.post("/products", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const productData = req.body;
    const productId = productData.id || "prod-" + Date.now();
    const newProduct = {
      ...productData,
      id: productId,
      totalUnitsSold: productData.totalUnitsSold || 0,
    };

    const batch = db.batch();
    const productRef = db.collection("businesses").doc(businessId).collection("products").doc(productId);
    batch.set(productRef, newProduct);

    if (newProduct.currentStock > 0) {
      const movementId = "mov-" + Date.now();
      const movementRef = db.collection("businesses").doc(businessId).collection("stockMovements").doc(movementId);
      const movement = {
        id: movementId,
        productId: productId,
        productName: newProduct.name,
        type: "in",
        quantity: newProduct.currentStock,
        previousStock: 0,
        newStock: newProduct.currentStock,
        reason: "Initial inventory setup",
        date: new Date().toISOString().split("T")[0],
      };
      batch.set(movementRef, movement);
    }

    await batch.commit();
    return res.json(newProduct);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.patch("/products/:id", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const productId = req.params.id;
    const updates = req.body;
    await db.collection("businesses").doc(businessId).collection("products").doc(productId).update(updates);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.delete("/products/:id", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const productId = req.params.id;
    await db.collection("businesses").doc(businessId).collection("products").doc(productId).delete();
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 3. STOCK MOVEMENTS
router.get("/inventory/movements", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const snapshot = await db
      .collection("businesses")
      .doc(businessId)
      .collection("stockMovements")
      .orderBy("date", "desc")
      .get();
    const list: any[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return res.json(list);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.post("/inventory/movements", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const { productId, qtyDelta, reason, type } = req.body;

    const productRef = db.collection("businesses").doc(businessId).collection("products").doc(productId);

    const result = await db.runTransaction(async (transaction) => {
      const productDoc = await transaction.get(productRef);
      if (!productDoc.exists) {
        throw new Error("Product does not exist");
      }

      const p = productDoc.data()!;
      const prevStock = p.currentStock || 0;
      const newStock = Math.max(0, prevStock + qtyDelta);

      const movementId = "mov-" + Date.now();
      const movementRef = db.collection("businesses").doc(businessId).collection("stockMovements").doc(movementId);
      const movement = {
        id: movementId,
        productId,
        productName: p.name,
        type,
        quantity: Math.abs(qtyDelta),
        previousStock: prevStock,
        newStock,
        reason,
        date: new Date().toISOString().split("T")[0],
      };

      transaction.update(productRef, {
        currentStock: newStock,
        lastRestockedDate: qtyDelta > 0 ? new Date().toISOString().split("T")[0] : (p.lastRestockedDate || ""),
      });
      transaction.set(movementRef, movement);

      return movement;
    });

    return res.json(result);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 4. INVOICES
router.get("/invoices", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    if (!requireOwnerRequest(req, res)) {
      return;
    }
    const snapshot = await db.collection("businesses").doc(businessId).collection("invoices").get();
    const list: any[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return res.json(list);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.post("/invoices", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    if (!requireOwnerRequest(req, res)) {
      return;
    }
    const invoiceData = req.body;
    const invoiceId = invoiceData.id || "inv-" + Date.now();

    const result = await db.runTransaction(async (transaction) => {
      const invoicesSnapshot = await transaction.get(
        db.collection("businesses").doc(businessId).collection("invoices")
      );
      const invoiceNumber = `INV-${new Date().getFullYear()}-${String(invoicesSnapshot.size + 101).padStart(3, "0")}`;

      const newInvoice = {
        ...invoiceData,
        id: invoiceId,
        invoiceNumber,
      };

      for (const item of newInvoice.items) {
        const productRef = db.collection("businesses").doc(businessId).collection("products").doc(item.productId);
        const productDoc = await transaction.get(productRef);
        if (productDoc.exists) {
          const p = productDoc.data()!;
          const prevStock = p.currentStock || 0;
          const newStock = Math.max(0, prevStock - item.quantity);
          transaction.update(productRef, {
            currentStock: newStock,
          });

          const movementId = "mov-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4);
          const movementRef = db.collection("businesses").doc(businessId).collection("stockMovements").doc(movementId);
          const movement = {
            id: movementId,
            productId: item.productId,
            productName: p.name,
            type: "out",
            quantity: item.quantity,
            previousStock: prevStock,
            newStock,
            reason: `Invoice ${invoiceNumber} created`,
            date: new Date().toISOString().split("T")[0],
          };
          transaction.set(movementRef, movement);
        }
      }

      if (newInvoice.customerId) {
        const customerRef = db.collection("businesses").doc(businessId).collection("customers").doc(newInvoice.customerId);
        const customerDoc = await transaction.get(customerRef);
        if (customerDoc.exists) {
          const c = customerDoc.data()!;
          const unpaidAmount = newInvoice.totalAmount - newInvoice.amountPaid;
          const totalPurchases = (c.totalPurchases || 0) + newInvoice.totalAmount;
          const creditBalance = (c.creditBalance || 0) + unpaidAmount;
          transaction.update(customerRef, {
            totalPurchases,
            creditBalance,
            lastOrderDate: newInvoice.date,
          });
        }
      }

      const invoiceRef = db.collection("businesses").doc(businessId).collection("invoices").doc(invoiceId);
      transaction.set(invoiceRef, newInvoice);

      return newInvoice;
    });

    return res.json(result);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.patch("/invoices/:id/status", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    if (!requireOwnerRequest(req, res)) {
      return;
    }
    const invoiceId = req.params.id;
    const { status, amountPaid } = req.body;

    const invoiceRef = db.collection("businesses").doc(businessId).collection("invoices").doc(invoiceId);

    await db.runTransaction(async (transaction) => {
      const invoiceDoc = await transaction.get(invoiceRef);
      if (!invoiceDoc.exists) {
        throw new Error("Invoice not found");
      }
      const inv = invoiceDoc.data()!;
      const oldPaid = inv.amountPaid || 0;
      const oldTotal = inv.totalAmount || 0;
      const updatedPaid = amountPaid !== undefined ? amountPaid : status === "paid" ? oldTotal : oldPaid;

      transaction.update(invoiceRef, {
        status,
        amountPaid: updatedPaid,
      });

      if (inv.customerId) {
        const customerRef = db.collection("businesses").doc(businessId).collection("customers").doc(inv.customerId);
        const customerDoc = await transaction.get(customerRef);
        if (customerDoc.exists) {
          const c = customerDoc.data()!;
          const oldUnpaid = oldTotal - oldPaid;
          const newUnpaid = oldTotal - updatedPaid;
          const diff = newUnpaid - oldUnpaid;
          const newCredit = Math.max(0, (c.creditBalance || 0) + diff);
          transaction.update(customerRef, {
            creditBalance: newCredit,
          });
        }
      }
    });

    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.delete("/invoices/:id", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    if (!requireOwnerRequest(req, res)) {
      return;
    }
    const invoiceId = req.params.id;
    await db.collection("businesses").doc(businessId).collection("invoices").doc(invoiceId).delete();
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 5. EXPENSES
router.get("/expenses", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    if (!requireOwnerRequest(req, res)) {
      return;
    }
    const snapshot = await db.collection("businesses").doc(businessId).collection("expenses").get();
    const list: any[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return res.json(list);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.post("/expenses", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    if (!requireOwnerRequest(req, res)) {
      return;
    }
    const expenseData = req.body;
    const expenseId = expenseData.id || "exp-" + Date.now();
    const newExp = {
      ...expenseData,
      id: expenseId,
    };
    await db.collection("businesses").doc(businessId).collection("expenses").doc(expenseId).set(newExp);
    return res.json(newExp);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.delete("/expenses/:id", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    if (!requireOwnerRequest(req, res)) {
      return;
    }
    const expenseId = req.params.id;
    await db.collection("businesses").doc(businessId).collection("expenses").doc(expenseId).delete();
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 6. CUSTOMERS
router.get("/customers", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const snapshot = await db.collection("businesses").doc(businessId).collection("customers").get();
    const list: any[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return res.json(list);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.post("/customers", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const customerData = req.body;
    const customerId = customerData.id || "cust-" + Date.now();
    const newCustomer = {
      ...customerData,
      id: customerId,
      totalPurchases: customerData.totalPurchases || 0,
      creditBalance: customerData.creditBalance || 0,
    };
    await db.collection("businesses").doc(businessId).collection("customers").doc(customerId).set(newCustomer);
    return res.json(newCustomer);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.patch("/customers/:id", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const customerId = req.params.id;
    const updates = req.body;
    await db.collection("businesses").doc(businessId).collection("customers").doc(customerId).update(updates);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.post("/customers/:id/payments", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const customerId = req.params.id;
    const { amount } = req.body;

    const customerRef = db.collection("businesses").doc(businessId).collection("customers").doc(customerId);

    await db.runTransaction(async (transaction) => {
      const customerDoc = await transaction.get(customerRef);
      if (!customerDoc.exists) {
        throw new Error("Customer not found");
      }
      const c = customerDoc.data()!;
      const oldCredit = c.creditBalance || 0;
      const newCredit = Math.max(0, oldCredit - amount);
      transaction.update(customerRef, {
        creditBalance: newCredit,
      });
    });

    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 7. SUPPLIERS
router.get("/suppliers", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const snapshot = await db.collection("businesses").doc(businessId).collection("suppliers").get();
    const list: any[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return res.json(list);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.post("/suppliers", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const supplierData = req.body;
    const supplierId = supplierData.id || "sup-" + Date.now();
    const newSupplier = {
      ...supplierData,
      id: supplierId,
    };
    await db.collection("businesses").doc(businessId).collection("suppliers").doc(supplierId).set(newSupplier);
    return res.json(newSupplier);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.patch("/suppliers/:id", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const supplierId = req.params.id;
    const updates = req.body;
    await db.collection("businesses").doc(businessId).collection("suppliers").doc(supplierId).update(updates);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 8. SOPS
router.get("/sops", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const snapshot = await db.collection("businesses").doc(businessId).collection("sops").get();
    const list: any[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return res.json(list);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.post("/sops", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const sopData = req.body;
    const sopId = sopData.id || "sop-" + Date.now();
    const newSop = {
      ...sopData,
      id: sopId,
    };
    await db.collection("businesses").doc(businessId).collection("sops").doc(sopId).set(newSop);
    return res.json(newSop);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.patch("/sops/:id", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const sopId = req.params.id;
    const updates = req.body;
    await db.collection("businesses").doc(businessId).collection("sops").doc(sopId).update(updates);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.delete("/sops/:id", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const sopId = req.params.id;
    await db.collection("businesses").doc(businessId).collection("sops").doc(sopId).delete();
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 9. AD CAMPAIGNS
router.get("/ad-campaigns", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const snapshot = await db.collection("businesses").doc(businessId).collection("adCampaigns").get();
    const list: any[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return res.json(list);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.post("/ad-campaigns", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const campaignData = req.body;
    const campaignId = campaignData.id || "ad-" + Date.now();
    const newCampaign = {
      ...campaignData,
      id: campaignId,
    };
    await db.collection("businesses").doc(businessId).collection("adCampaigns").doc(campaignId).set(newCampaign);
    return res.json(newCampaign);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

router.delete("/ad-campaigns/:id", async (req, res) => {
  try {
    const businessId = getBusinessId(req);
    const campaignId = req.params.id;
    await db.collection("businesses").doc(businessId).collection("adCampaigns").doc(campaignId).delete();
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 10. ADMIN RESET / SEED
router.post("/admin/reset-demo", async (req, res) => {
  try {
    const businessId = getBusinessId(req);

    const deleteCollection = async (collectionRef: any) => {
      const snapshot = await collectionRef.get();
      const batch = db.batch();
      snapshot.forEach((doc: any) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    };

    const businessDocRef = db.collection("businesses").doc(businessId);

    await deleteCollection(businessDocRef.collection("products"));
    await deleteCollection(businessDocRef.collection("stockMovements"));
    await deleteCollection(businessDocRef.collection("invoices"));
    await deleteCollection(businessDocRef.collection("expenses"));
    await deleteCollection(businessDocRef.collection("customers"));
    await deleteCollection(businessDocRef.collection("suppliers"));
    await deleteCollection(businessDocRef.collection("sops"));
    await deleteCollection(businessDocRef.collection("adCampaigns"));
    await deleteCollection(businessDocRef.collection("knowledgeDocuments"));

    const {
      initialBusinessProfile,
      initialProducts,
      initialCustomers,
      initialSuppliers,
      initialInvoices,
      initialExpenses,
      initialSops,
      initialAdCampaigns,
    } = await import("../src/mockData");

    await businessDocRef.set(initialBusinessProfile);

    const batch = db.batch();
    initialProducts.forEach((p) => {
      batch.set(businessDocRef.collection("products").doc(p.id), p);
    });
    initialCustomers.forEach((c) => {
      batch.set(businessDocRef.collection("customers").doc(c.id), c);
    });
    initialSuppliers.forEach((s) => {
      batch.set(businessDocRef.collection("suppliers").doc(s.id), s);
    });
    initialInvoices.forEach((i) => {
      batch.set(businessDocRef.collection("invoices").doc(i.id), i);
    });
    initialExpenses.forEach((e) => {
      batch.set(businessDocRef.collection("expenses").doc(e.id), e);
    });
    initialSops.forEach((sop) => {
      batch.set(businessDocRef.collection("sops").doc(sop.id || "sop-" + Date.now() + Math.random()), sop);
    });
    initialAdCampaigns.forEach((c) => {
      batch.set(businessDocRef.collection("adCampaigns").doc(c.id), c);
    });

    await batch.commit();
    return res.json({ success: true, seeded: true });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});
