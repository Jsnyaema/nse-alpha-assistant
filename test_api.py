#!/usr/bin/env python3
"""
Test script to verify NSE Alpha Assistant API functionality
"""

import requests
import json

def test_api():
    base_url = "http://localhost:8000"
    
    print("Testing NSE Alpha Assistant API")
    print("=" * 50)
    
    # Test health endpoint
    print("\n1. Health Check:")
    try:
        response = requests.get(f"{base_url}/api/health")
        print(f"   Status: {response.status_code}")
        print(f"   Response: {response.json()}")
    except Exception as e:
        print(f"   Error: {e}")
    
    # Test SCOM quote
    print("\n2. SCOM Quote:")
    try:
        response = requests.get(f"{base_url}/api/quote/SCOM")
        print(f"   Status: {response.status_code}")
        quote = response.json()
        print(f"   Ticker: {quote['ticker']}")
        print(f"   Price: KES {quote['price']:.2f}")
        print(f"   Change: {quote['change']:.2f} ({quote['changePercent']:.2f}%)")
        if 'market_cap' in quote:
            print(f"   Market Cap: KES {quote['market_cap']:.0f}")
    except Exception as e:
        print(f"   Error: {e}")
    
    # Test SCOM advisory with risk score
    print("\n3. SCOM Advisory (with Risk Score):")
    try:
        response = requests.get(f"{base_url}/api/advisory/SCOM")
        print(f"   Status: {response.status_code}")
        advisory = response.json()
        print(f"   Signal: {advisory['signal']}")
        print(f"   Confidence: {advisory['confidence']:.1%}")
        print(f"   Risk Score: {advisory['risk_score']:.1f}/100")
        print(f"   Target Price: KES {advisory['target_price']:.2f}")
        print(f"   Stop Loss: KES {advisory['stop_loss']:.2f}")
        
        # Risk assessment
        risk = advisory['risk_score']
        if risk < 30:
            risk_level = "LOW RISK"
        elif risk < 70:
            risk_level = "MEDIUM RISK"
        else:
            risk_level = "HIGH RISK"
        print(f"   Risk Level: {risk_level}")
        
    except Exception as e:
        print(f"   Error: {e}")
    
    print("\nAPI Test Complete!")

if __name__ == "__main__":
    test_api()
