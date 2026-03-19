using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FinanceAI.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddCreatedAtToPortfolio : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAt",
                table: "Portfolios",
                type: "timestamptz",
                nullable: false,
                defaultValueSql: "NOW()");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "Portfolios");
        }
    }
}
