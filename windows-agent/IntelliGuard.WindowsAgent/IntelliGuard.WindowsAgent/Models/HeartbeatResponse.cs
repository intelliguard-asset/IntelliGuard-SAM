using System;
using System.Collections.Generic;

namespace IntelliGuard.WindowsAgent.Models
{
    public class HeartbeatResponse
    {
        public string? Message { get; set; }
        public int AgentId { get; set; }
        public int AssetId { get; set; }
        public string? AssetStatus { get; set; }
        public List<CommandDto>? Commands { get; set; }
        public DateTime Timestamp { get; set; }
    }
}