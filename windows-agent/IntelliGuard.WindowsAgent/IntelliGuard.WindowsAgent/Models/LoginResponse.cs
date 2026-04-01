using System;
using System.Collections.Generic;
using System.Text;

namespace IntelliGuard.WindowsAgent.Models
{
    internal class LoginResponse
    {
        public string Token { get; set; } = string.Empty;
        public UserDto User { get; set; } = new();
    }
}
