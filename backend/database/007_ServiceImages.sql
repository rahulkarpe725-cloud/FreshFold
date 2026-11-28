USE [FreshfoldLaundry];
GO

IF COL_LENGTH(N'dbo.Services', N'ImageUrl') IS NULL
BEGIN
    ALTER TABLE dbo.Services
    ADD ImageUrl nvarchar(500) NULL;
END;
GO
