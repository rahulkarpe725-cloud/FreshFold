USE [FreshfoldLaundry];
GO

INSERT INTO dbo.Branches (Id, Name, Location)
SELECT seed.Id, seed.Name, seed.Location
FROM (VALUES
    (N'shivajinagar', N'Shivajinagar', N'FC Road, Pune'),
    (N'kothrud', N'Kothrud', N'Paud Road, Pune'),
    (N'baner', N'Baner', N'Baner Road, Pune')
) AS seed (Id, Name, Location)
WHERE NOT EXISTS
(
    SELECT 1
    FROM dbo.Branches AS existing
    WHERE existing.Id = seed.Id
);
GO

INSERT INTO dbo.Customers (Id, Name, Phone, Email)
SELECT seed.Id, seed.Name, seed.Phone, seed.Email
FROM (VALUES
    ('00000000-0000-0000-0000-000000001001', N'Aarav Patil', N'+91 98765 40132', N'aarav.patil@example.com'),
    ('00000000-0000-0000-0000-000000001002', N'Isha Deshmukh', N'+91 98765 40184', N'isha.deshmukh@example.com'),
    ('00000000-0000-0000-0000-000000001003', N'Rohan Kulkarni', N'+91 98765 40148', N'rohan.kulkarni@example.com'),
    ('00000000-0000-0000-0000-000000001004', N'Ananya Joshi', N'+91 98765 40173', N'ananya.joshi@example.com'),
    ('00000000-0000-0000-0000-000000001005', N'Siddharth Shinde', N'+91 98765 40191', N'siddharth.shinde@example.com'),
    ('00000000-0000-0000-0000-000000001006', N'Meera Pawar', N'+91 98765 40126', N'meera.pawar@example.com'),
    ('00000000-0000-0000-0000-000000001007', N'Aditya Jadhav', N'+91 98765 40165', N'aditya.jadhav@example.com'),
    ('00000000-0000-0000-0000-000000001008', N'Sneha More', N'+91 98765 40157', N'sneha.more@example.com')
) AS seed (Id, Name, Phone, Email)
WHERE NOT EXISTS
(
    SELECT 1
    FROM dbo.Customers AS existing
    WHERE existing.Id = seed.Id
);
GO
