using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IntelliGuard.API.Migrations
{
    /// <inheritdoc />
    public partial class AddAgentTokenAuth : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsRevoked",
                table: "WindowsAgents",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "TokenHash",
                table: "WindowsAgents",
                type: "text",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_WindowsAgents_TokenHash",
                table: "WindowsAgents",
                column: "TokenHash");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_WindowsAgents_TokenHash",
                table: "WindowsAgents");

            migrationBuilder.DropColumn(
                name: "IsRevoked",
                table: "WindowsAgents");

            migrationBuilder.DropColumn(
                name: "TokenHash",
                table: "WindowsAgents");
        }
    }
}
