USE [FreshfoldLaundry];
GO

IF COL_LENGTH(N'dbo.Customers', N'LocalName') IS NULL
BEGIN
    ALTER TABLE dbo.Customers
        ADD LocalName nvarchar(150) NULL;
END;
GO
