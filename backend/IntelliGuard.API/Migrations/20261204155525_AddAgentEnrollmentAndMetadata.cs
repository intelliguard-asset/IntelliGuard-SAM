using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace IntelliGuard.API.Migrations
{
    /// <inheritdoc />
    public partial class AddAgentEnrollmentAndMetadata : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AgentVersion",
                table: "WindowsAgents",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Hostname",
                table: "WindowsAgents",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OsVersion",
                table: "WindowsAgents",
                type: "text",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "AgentEnrollmentTokens",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    TokenHash = table.Column<string>(type: "text", nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    MaxUses = table.Column<int>(type: "integer", nullable: false),
                    UseCount = table.Column<int>(type: "integer", nullable: false),
                    AllowReenroll = table.Column<bool>(type: "boolean", nullable: false),
                    IsRevoked = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedByUserId = table.Column<int>(type: "integer", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AgentEnrollmentTokens", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AgentEnrollmentTokens_TokenHash",
                table: "AgentEnrollmentTokens",
                column: "TokenHash",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AgentEnrollmentTokens");

            migrationBuilder.DropColumn(
                name: "AgentVersion",
                table: "WindowsAgents");

            migrationBuilder.DropColumn(
                name: "Hostname",
                table: "WindowsAgents");

            migrationBuilder.DropColumn(
                name: "OsVersion",
                table: "WindowsAgents");
        }
    }
}
