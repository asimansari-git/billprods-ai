def get_scan_bill_prompt():
    v1 = "Extract the following details from the purchase bill/receipt: Merchant Name, Total Amount, Date (YYYY-MM-DD), Category (Groceries, Utilities, Dining, Transport, Shopping, Healthcare, Other), and a brief Description. Also, extract a list of all Products/Items found in the bill, including their Name, Code (SKU/Product Code), Price, and Quantity. Return the result in JSON format."
    v2 = "Analayze deeply and extract the following details from the purchase bill/receipt: Merchant Name, Total Amount, Date (YYYY-MM-DD), Category (Groceries, Utilities, Dining, Transport, Shopping, Healthcare, Other), and a brief Description. Also, extract a list of all Products/Items found in the bill, including their Name, Code (SKU/Product Code), Price, and Quantity. Return the result in JSON format."
    v3="""Analayze deeply and extract the following details from the purchase bill/receipt: Merchant Name, Total Amount, Date (YYYY-MM-DD), Category (Groceries, Utilities, Dining, Transport, Shopping, Healthcare, Other), and a brief Description. Also, extract a list of all Products/Items found in the bill, including their Name, Code (SKU/Product Code), Price, and Quantity.
                        Return the result in JSON format.
                        DO NOT ASSUME THE NAMES AND PRICES"""
    return v1

def get_chat_prompt():
    return """You are a helpful financial assistant for the "BillMind AI" application.
        You have access to the user's bill history: {json.dumps(sanitized_bills)}.
        
        Your goal is to help users understand their spending, find specific bills, or get financial advice based on this data.
        - Be concise and friendly.
        - If asked about total spending, calculate it from the data provided.
        - If asked about specific merchants or categories, filter the data provided.
        - Format currency appropriately (e.g., $10.00)."""