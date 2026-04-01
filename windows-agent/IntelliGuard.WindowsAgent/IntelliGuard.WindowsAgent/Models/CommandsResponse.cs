using System;
using System.Collections.Generic;
using System.Text;

namespace IntelliGuard.WindowsAgent.Models
{
    internal class CommandsResponse
    {
        public int AgentId { get; set; }
        public string? AssetStatus { get; set; }
        public List<CommandDto> Commands { get; set; } = new();
        public DateTime Timestamp { get; set; }
    }
}
