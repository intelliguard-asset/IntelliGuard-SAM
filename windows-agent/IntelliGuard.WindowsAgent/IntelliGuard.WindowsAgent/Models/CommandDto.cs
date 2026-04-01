using System;
using System.Collections.Generic;
using System.Text;

namespace IntelliGuard.WindowsAgent.Models
{
    public class CommandDto
    {
        public int CommandId { get; set; }
        public string CommandList { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
    }
}
