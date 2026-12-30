CREATE TYPE "Role" AS ENUM ('ADMINISTRATOR', 'SITE_MANAGER', 'COUNTER', 'CASHIER', 'ACCOUNTS', 'COMPANY_VIEWER');
CREATE TYPE "OrderSource" AS ENUM ('COUNTER', 'CAPTAIN', 'TABLE_QR', 'ORDER_DESK');
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PREPARING', 'READY', 'SERVED', 'CANCELLED');
CREATE TABLE "Company" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE "Outlet" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "companyId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE "Station" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "outletId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE "Staff" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "companyId" TEXT NOT NULL,
  "outletId" TEXT,
  "username" TEXT NOT NULL,
  "password" TEXT NOT NULL,
  "role" "Role" NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE "MenuItem" (
  "code" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL
);
CREATE TABLE "MenuOffer" (
  "id" SERIAL NOT NULL PRIMARY KEY,
  "itemCode" TEXT NOT NULL,
  "outlet" TEXT NOT NULL,
  "station" TEXT NOT NULL,
  "price" DECIMAL(10,2) NOT NULL,
  "veg" BOOLEAN NOT NULL,
  "slot" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL,
  "choices" TEXT[],
  "portions" TEXT[]
);
CREATE TABLE "Order" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "source" "OrderSource" NOT NULL,
  "outlet" TEXT NOT NULL,
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
  "total" DECIMAL(10,2) NOT NULL,
  "lines" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "Staff_username_key" ON "Staff"("username");
CREATE UNIQUE INDEX "MenuOffer_itemCode_outlet_key" ON "MenuOffer" ("itemCode", "outlet");
ALTER TABLE "Outlet" ADD CONSTRAINT "Outlet_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Station" ADD CONSTRAINT "Station_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Staff" ADD CONSTRAINT "Staff_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Staff" ADD CONSTRAINT "Staff_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MenuOffer" ADD CONSTRAINT "MenuOffer_itemCode_fkey" FOREIGN KEY ("itemCode") REFERENCES "MenuItem"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
