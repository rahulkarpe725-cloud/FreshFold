USE [FreshfoldLaundry];
GO

IF COL_LENGTH(N'dbo.Services', N'MarathiName') IS NOT NULL
   AND COL_LENGTH(N'dbo.Services', N'LocalName') IS NULL
BEGIN
    EXEC sp_rename N'dbo.Services.MarathiName', N'LocalName', N'COLUMN';
END;
GO

IF COL_LENGTH(N'dbo.Services', N'LocalName') IS NULL
BEGIN
    THROW 50001, 'Services.LocalName could not be found or renamed from Services.MarathiName.', 1;
END;
GO

ALTER TABLE dbo.Services
ALTER COLUMN LocalName nvarchar(100) NULL;
GO
