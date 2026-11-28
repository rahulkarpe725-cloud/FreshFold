USE [FreshfoldLaundry];
GO

-- Deletes customer/order data only.
-- Preserves branches and service catalog records.
-- Review this script before running it.

SET XACT_ABORT ON;

BEGIN TRANSACTION;

DELETE FROM dbo.OrderPayments;
DELETE FROM dbo.OrderServiceLines;
DELETE FROM dbo.Orders;
DELETE FROM dbo.Customers;

COMMIT TRANSACTION;
GO

-- Optional: reset generated order numbers to start at LD-2049 again.
-- Run only after the cleanup above is complete.
DBCC CHECKIDENT ('dbo.Orders', RESEED, 2048);
GO
