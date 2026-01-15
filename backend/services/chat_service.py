"""
Financial Chatbot Service
Provides financial analysis and market insights
"""

from typing import Dict, Any, List
import os
from datetime import datetime

class FinancialChatService:
    """Financial analysis chatbot"""
    
    def __init__(self):
        # Initialize chat service
        pass
    
    def get_mock_response(self, question: str) -> str:
        """Generate mock financial responses for demo purposes"""
        question_lower = question.lower()
        
        if any(word in question_lower for word in ['safaricom', 'scom', 'telecom']):
            return """Safaricom (SCOM) Analysis:

📊 **Market Position**: Safaricom is East Africa's largest telecom company and a blue-chip stock on the NSE.

📈 **Key Factors**:
- M-Pesa mobile money platform dominance
- Strong market share in Kenyan telecom
- Expansion into data and fiber services
- Dividend yield typically 3-7%

⚠️ **Risk Considerations**:
- Regulatory changes in telecom sector
- Competition from other operators
- Currency fluctuation impacts
- Dependence on Kenyan economy

💡 **Educational Insight**: Telecom stocks are often considered defensive investments due to consistent demand for communication services.

*Disclaimer: This analysis is for educational purposes only and not licensed financial advice. Always consult with qualified financial advisors.*

How would you like to explore Safaricom's financial metrics further?"""

        elif any(word in question_lower for word in ['nse', 'nairobi', 'kenya', 'market']):
            return """NSE Market Overview:

🇰🇪 **Nairobi Securities Exchange**:
- Primary securities exchange in Kenya
- Market cap: Approximately KES 2.5 trillion
- Main indices: NSE 20, NSE 25, NASI

📊 **Market Characteristics**:
- Emerging market with growth potential
- Focus on banking, telecom, and manufacturing sectors
- Influenced by foreign investor flows
- Currency risk considerations

⚠️ **Market Risks**:
- Political stability factors
- Currency depreciation risk
- Liquidity constraints in some stocks
- Limited diversification compared to developed markets

💡 **Trading Strategy**: Consider dollar-cost averaging and long-term perspective for NSE investments.

*Disclaimer: This market overview is educational and not financial advice.*

What specific aspect of the NSE would you like to explore?"""

        elif any(word in question_lower for word in ['risk', 'risky', 'safe', 'investment']):
            return """Investment Risk Analysis:

🎯 **Risk Assessment Framework**:

**Low Risk (0-30)**:
- Blue-chip stocks like Safaricom
- Government bonds
- Stable dividend-paying companies

**Medium Risk (31-70)**:
- Mid-cap stocks
- Sector-specific investments
- Growth companies with established track records

**High Risk (71-100)**:
- Penny stocks
- New listings
- Highly volatile securities

📊 **Risk Management Principles**:
1. Diversification across sectors
2. Position sizing (max 15% per stock)
3. Regular portfolio rebalancing
4. Stop-loss considerations

💡 **Key Insight**: Risk and return are correlated - higher potential returns typically come with higher risk.

*Disclaimer: Risk assessment is educational and not personalized financial advice.*

Would you like to analyze risk for a specific investment?"""

        else:
            return f"""Financial Analysis Response:

📊 **Topic**: {question}

I can help you with financial analysis on topics including:
- NSE listed companies (Safaricom, Equity, KCB, etc.)
- Market trends and technical analysis
- Risk assessment strategies
- Investment education

💡 **Current Market Context**: The NSE has been experiencing moderate volatility with opportunities in telecom and banking sectors.

⚠️ **Important Disclaimer**: All analysis provided is for educational purposes only and not licensed financial advice under CMA regulations.

*Disclaimer: This is not financial advice. Please consult qualified financial advisors for investment decisions.*

What specific financial topic would you like to explore in detail?"""
    
    async def get_response(self, question: str) -> Dict[str, Any]:
        """Get chat response"""
        try:
            # Use mock responses for now
            response = self.get_mock_response(question)
            
            return {
                "response": response,
                "timestamp": datetime.now().isoformat(),
                "question": question
            }
            
        except Exception as e:
            return {
                "response": f"I apologize, but I'm experiencing technical difficulties. Error: {str(e)}",
                "timestamp": datetime.now().isoformat(),
                "question": question,
                "error": True
            }
    
    def clear_memory(self):
        """Clear conversation memory"""
        pass

# Global chat service instance
chat_service = FinancialChatService()
