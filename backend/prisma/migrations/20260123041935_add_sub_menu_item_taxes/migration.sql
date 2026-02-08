-- CreateTable
CREATE TABLE "sub_menu_item_taxes" (
    "subMenuItemId" TEXT NOT NULL,
    "taxId" TEXT NOT NULL,

    CONSTRAINT "sub_menu_item_taxes_pkey" PRIMARY KEY ("subMenuItemId","taxId")
);

-- AddForeignKey
ALTER TABLE "sub_menu_item_taxes" ADD CONSTRAINT "sub_menu_item_taxes_subMenuItemId_fkey" FOREIGN KEY ("subMenuItemId") REFERENCES "sub_menu_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_menu_item_taxes" ADD CONSTRAINT "sub_menu_item_taxes_taxId_fkey" FOREIGN KEY ("taxId") REFERENCES "taxes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
